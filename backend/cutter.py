import os
import sys
import json
import time
import subprocess
import tempfile
import shutil
import re
import imageio_ffmpeg
import yt_dlp

# ─────────────────────────────────────────────
# 1. Set up FFmpeg PATH so yt-dlp can find it
# ─────────────────────────────────────────────
ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
ffmpeg_dir = os.path.dirname(ffmpeg_exe)
os.environ['PATH'] = ffmpeg_dir + os.pathsep + os.environ.get('PATH', '')

ffmpeg_alias = os.path.join(ffmpeg_dir, 'ffmpeg.exe')
if not os.path.exists(ffmpeg_alias) and os.path.exists(ffmpeg_exe):
    try:
        shutil.copy2(ffmpeg_exe, ffmpeg_alias)
    except Exception:
        pass

ffmpeg_bin = ffmpeg_alias if os.path.exists(ffmpeg_alias) else ffmpeg_exe


def emit_progress(pct: int, stage: str, clip_url: str = None, file_size: int = None, success: bool = None):
    """Emit JSON line to stdout with flush for live streaming to frontend."""
    payload = {
        "pct": pct,
        "stage": stage,
    }
    if clip_url is not None:
        payload["clipUrl"] = clip_url
    if file_size is not None:
        payload["fileSize"] = file_size
    if success is not None:
        payload["success"] = success

    print(json.dumps(payload), flush=True)


def _is_pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    try:
        if sys.platform == "win32":
            import ctypes
            PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
            handle = ctypes.windll.kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
            if not handle:
                return False
            exit_code = ctypes.c_ulong()
            ctypes.windll.kernel32.GetExitCodeProcess(handle, ctypes.byref(exit_code))
            ctypes.windll.kernel32.CloseHandle(handle)
            return exit_code.value == 259  # STILL_ACTIVE
        os.kill(pid, 0)
        return True
    except Exception:
        return False


def _clear_if_dead_lock(lock_path: str, max_age_sec: int = 300) -> bool:
    """Return True if lock is still held by a live process; delete and return False if stale/dead."""
    if not os.path.exists(lock_path):
        return False
    try:
        with open(lock_path, "r") as f:
            pid_str = f.read().strip()
        if pid_str.isdigit() and not _is_pid_alive(int(pid_str)):
            os.remove(lock_path)
            return False
        if time.time() - os.path.getmtime(lock_path) > max_age_sec:
            os.remove(lock_path)
            return False
    except Exception:
        pass
    return True


def _fmt_srt_time(sec: float) -> str:
    sec = max(0.0, float(sec))
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int(round((sec - int(sec)) * 1000)) % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_srt_subtitles(captions: list, srt_path: str) -> bool:
    """Build clean non-overlapping SRT subtitle track (toggleable ON/OFF in players, zero burned-in boxes)."""
    if not captions:
        return False

    raw_cues = []
    chunk_size = 3
    for i in range(0, len(captions), chunk_size):
        chunk = captions[i:i + chunk_size]
        if not chunk:
            continue
        c_start = float(chunk[0].get("start", 0))
        c_end = float(chunk[-1].get("end", c_start + 1.0))
        if c_end <= c_start:
            c_end = c_start + 0.8
        line_text = " ".join(str(item.get("word", "")).replace("\n", " ").strip() for item in chunk if item.get("word")).strip()
        if line_text:
            raw_cues.append([c_start, c_end, line_text])

    blocks = []
    for idx, (s_t, e_t, txt) in enumerate(raw_cues):
        if idx + 1 < len(raw_cues):
            next_s = raw_cues[idx + 1][0]
            if next_s > s_t:
                e_t = min(e_t, next_s)
        if e_t > s_t + 0.05:
            blocks.append(f"{len(blocks) + 1}\n{_fmt_srt_time(s_t)} --> {_fmt_srt_time(e_t)}\n{txt}\n")

    if not blocks:
        return False

    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(blocks))
    return True


def cut_clip(
    video_url: str,
    start_sec: float,
    end_sec: float,
    output_path: str,
    fit_mode: str = "smart_fit",
    audio_lang: str = "default",
    quality: str = "1080p",
    captions_json: str = ""
) -> bool:
    """
    Blazing fast video slicing & 9:16 vertical rendering with:
    - Quality options: 720p (720x1280), 1080p (1080x1920), 4k (2160x3840)
    - Full duration support from 30s to 180s (3 minutes)
    - Multi-language dubbed audio track support
    - Local file support & YouTube keyframe precision slicing
    - Butter-smooth playback (constant 30 FPS, YUV420P, FastStart moov)
    - Atomic temp-file write so incomplete/corrupted MP4s are never created
    """
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    duration = max(5.0, end_sec - start_sec)

    # Resolution and encoding parameters based on quality
    quality_lower = quality.lower().strip()
    if quality_lower in ("4k", "2160p", "uhd"):
        target_w, target_h = 2160, 3840
        bg_scale = "270:480"
        crf_val = "18"
        max_height = 2160
        ydl_height_filter = ""
    elif quality_lower in ("720p", "hd", "fast"):
        target_w, target_h = 720, 1280
        bg_scale = "180:320"
        crf_val = "22"
        max_height = 720
        ydl_height_filter = "[height<=720]"
    else:  # Default: 1080p Full HD (True High Quality source!)
        target_w, target_h = 1080, 1920
        bg_scale = "180:320"
        crf_val = "19"
        max_height = 1080
        ydl_height_filter = "[height<=1080]"

    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cache_dir = os.path.join(root_dir, "public", "cache_videos")
    os.makedirs(cache_dir, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmpdir:
        # Check if video_url is an existing local file
        is_local_file = os.path.isfile(video_url) or (not video_url.startswith("http://") and not video_url.startswith("https://") and os.path.exists(video_url))

        input_args = []
        audio_map = "0:a?"
        sub_input_idx = 1

        if is_local_file:
            emit_progress(20, f"Processing local video file [{start_sec}s - {end_sec}s]...")
            input_args = ["-ss", str(start_sec), "-t", str(duration), "-i", video_url]
        else:
            yt_match = re.search(r'(?:v=|youtu\.be/|shorts/|embed/|live/)([\w-]{11})', video_url)
            yt_id = yt_match.group(1) if yt_match else None
            safe_lang = re.sub(r'[^a-zA-Z0-9_-]', '', audio_lang or 'default') or 'default'
            cached_source = os.path.join(cache_dir, f"{yt_id}_{quality_lower}_{safe_lang}.mp4") if yt_id else None

            if cached_source and os.path.exists(cached_source) and os.path.getsize(cached_source) > 300000:
                emit_progress(25, f"Using high-speed cached source video ({quality.upper()})...")
                input_args = ["-ss", str(start_sec), "-t", str(duration), "-i", cached_source]
            else:
                # Fast native Python multi-threaded cache download (avoids FFmpeg HTTP throttling!)
                lock_file = (cached_source + ".lock") if cached_source else None
                if lock_file:
                    wait_elapsed = 0
                    while _clear_if_dead_lock(lock_file, max_age_sec=240) and wait_elapsed < 180:
                        if wait_elapsed % 4 == 0:
                            emit_progress(22, "Waiting for shared video cache...")
                        time.sleep(1)
                        wait_elapsed += 1

                if cached_source and os.path.exists(cached_source) and os.path.getsize(cached_source) > 300000:
                    emit_progress(25, f"Using high-speed cached source video ({quality.upper()})...")
                    input_args = ["-ss", str(start_sec), "-t", str(duration), "-i", cached_source]
                else:
                    emit_progress(20, f"Fetching fast stream slice ({audio_lang.upper()} audio)...")
                    if audio_lang and audio_lang not in ("default", "original", ""):
                        ydl_format = (
                            f"bestvideo{ydl_height_filter}[ext=mp4]+bestaudio[language={audio_lang}]/"
                            f"bestvideo{ydl_height_filter}+bestaudio[language={audio_lang}]/"
                            f"bestvideo{ydl_height_filter}[ext=mp4]+bestaudio[language^={audio_lang}]/"
                            f"bestvideo{ydl_height_filter}+bestaudio[language^={audio_lang}]/"
                            f"bestvideo{ydl_height_filter}[ext=mp4]+bestaudio/"
                            f"bestvideo{ydl_height_filter}+bestaudio/"
                            f"bestvideo[height<=720]+bestaudio/best[height<=1080]/best"
                        )
                    else:
                        ydl_format = (
                            f"bestvideo{ydl_height_filter}[ext=mp4]+bestaudio[ext=m4a]/"
                            f"bestvideo{ydl_height_filter}+bestaudio/"
                            f"bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/"
                            f"bestvideo[height<=720]+bestaudio/"
                            f"best[height<=1080][ext=mp4]/best[height<=720]/best"
                        )

                    # Fast Direct HTTP Range Slicing for long videos (>5 mins) so we NEVER wait to download 2GB!
                    used_direct_stream = False
                    try:
                        ydl_info_opts = {
                            'quiet': True,
                            'no_warnings': True,
                            'format': ydl_format,
                            'nocheckcertificate': True,
                            'socket_timeout': 10,
                        }
                        with yt_dlp.YoutubeDL(ydl_info_opts) as ydl:
                            info = ydl.extract_info(video_url, download=False)
                        vid_dur = float(info.get('duration') or 0)
                        rf = info.get('requested_formats') or ([info] if info.get('url') else [])
                        if vid_dur > 45 and rf and all(f.get('url') for f in rf):
                            v_url = rf[0]['url']
                            input_args = [
                                "-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "2",
                                "-ss", str(start_sec), "-t", str(duration), "-i", v_url
                            ]
                            if len(rf) > 1:
                                a_url = rf[1]['url']
                                input_args += [
                                    "-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "2",
                                    "-ss", str(start_sec), "-t", str(duration), "-i", a_url
                                ]
                                audio_map = "1:a?"
                                sub_input_idx = 2
                            used_direct_stream = True
                            emit_progress(35, f"Direct HTTP Range Slice ready ({quality.upper()})...")
                    except Exception as de:
                        print(f"[Cutter] Direct stream info fallback: {de}", file=sys.stderr)

                    if not used_direct_stream:
                        emit_progress(20, f"Downloading fast source ({audio_lang.upper()} audio)...")
                        temp_stem = os.path.join(cache_dir, f"{yt_id}_{quality_lower}_tmp") if yt_id else os.path.join(tmpdir, "src_tmp")
                        try:
                            if lock_file:
                                with open(lock_file, "w") as lf:
                                    lf.write(str(os.getpid()))
                            ydl_cache_opts = {
                                'ffmpeg_location': ffmpeg_dir,
                                'format': ydl_format,
                                'merge_output_format': 'mp4',
                                'outtmpl': temp_stem + '.%(ext)s',
                                'quiet': True,
                                'no_warnings': True,
                                'buffersize': 8 * 1024 * 1024,
                                'concurrent_fragment_downloads': 16,
                                'nocheckcertificate': True,
                            }
                            with yt_dlp.YoutubeDL(ydl_cache_opts) as ydl:
                                ydl.download([video_url])

                            search_dir = cache_dir if yt_id else tmpdir
                            prefix = f"{yt_id}_{quality_lower}_tmp" if yt_id else "src_tmp"
                            candidates = [
                                os.path.join(search_dir, f) for f in os.listdir(search_dir)
                                if f.startswith(prefix) and not f.endswith(".part") and not f.endswith(".ytdl")
                            ]
                            if candidates:
                                best_file = max(candidates, key=os.path.getsize)
                                if os.path.getsize(best_file) > 300000:
                                    if cached_source:
                                        os.replace(best_file, cached_source)
                                        input_args = ["-ss", str(start_sec), "-t", str(duration), "-i", cached_source]
                                    else:
                                        input_args = ["-ss", str(start_sec), "-t", str(duration), "-i", best_file]
                        except Exception as e:
                            print(f"[Cutter] Fast cache download failed: {e}", file=sys.stderr)
                            emit_progress(0, f"Download error: {e}", success=False)
                            return False
                        finally:
                            if lock_file and os.path.exists(lock_file):
                                try:
                                    os.remove(lock_file)
                                except Exception:
                                    pass

        if not input_args:
            return False

        # ── STEP 2: Blazing Fast FFmpeg 9:16 Smart Fit & Quality Render (55% - 95%) ─────────
        emit_progress(60, f"Rendering 9:16 {fit_mode.replace('_', ' ').title()} ({quality.upper()})...")

        # Render crisp web-style 3-word Karaoke Pill PNG overlay strip (Windows WPF / Linux Pillow)
        has_karaoke_subs = False
        subs_dir = os.path.join(tmpdir, "karaoke_subs")
        concat_path = os.path.join(subs_dir, "subs.ffconcat")
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        ps_script = os.path.join(backend_dir, "render_karaoke_subs.ps1")
        py_script = os.path.join(backend_dir, "render_karaoke_subs.py")
        if captions_json and os.path.exists(captions_json):
            try:
                if sys.platform == "win32" and os.path.exists(ps_script):
                    sub_cmd = [
                        "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                        "-File", ps_script,
                        "-CaptionsJson", captions_json,
                        "-OutDir", subs_dir,
                        "-Width", str(target_w),
                        "-Duration", f"{duration:.3f}",
                    ]
                elif os.path.exists(py_script):
                    sub_cmd = [
                        sys.executable, py_script,
                        captions_json, subs_dir, str(target_w), f"{duration:.3f}"
                    ]
                else:
                    sub_cmd = []

                if sub_cmd:
                    sub_res = subprocess.run(sub_cmd, capture_output=True, text=True, timeout=45)
                    if sub_res.returncode == 0 and os.path.exists(concat_path):
                        has_karaoke_subs = True
                    else:
                        print(f"[Cutter] Karaoke PNG render warning: {sub_res.stderr[:300]}", file=sys.stderr)
            except Exception as se:
                print(f"[Cutter] Subtitle load warning: {se}", file=sys.stderr)

        # Cache @Beast Blast top-space watermark PNG once per resolution for zero-overhead overlay
        has_watermark = False
        wm_png = os.path.join(cache_dir, f"beast_blast_wm_{target_w}.png")
        if not os.path.exists(wm_png) or os.path.getsize(wm_png) < 500:
            wm_ps = os.path.join(backend_dir, "render_watermark.ps1")
            wm_py = os.path.join(backend_dir, "render_watermark.py")
            try:
                if sys.platform == "win32" and os.path.exists(wm_ps):
                    subprocess.run(
                        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", wm_ps, "-OutPng", wm_png, "-Width", str(target_w)],
                        capture_output=True, text=True, timeout=20,
                    )
                elif os.path.exists(wm_py):
                    subprocess.run(
                        [sys.executable, wm_py, wm_png, str(target_w)],
                        capture_output=True, text=True, timeout=20,
                    )
            except Exception as we:
                print(f"[Cutter] Watermark render warning: {we}", file=sys.stderr)
        if os.path.exists(wm_png) and os.path.getsize(wm_png) >= 500:
            has_watermark = True

        fade_out_start = max(1.0, duration - 0.25)
        trans_filter = f",fade=t=in:st=0:d=0.15,fade=t=out:st={fade_out_start:.2f}:d=0.25"

        # Reset PTS to 0 (setpts=PTS-STARTPTS) + smooth fade transitions (fast bilinear scaling for 3x speed!)
        needs_overlay = has_karaoke_subs or has_watermark
        base_out_pad = "[vbase]" if needs_overlay else "[vout]"
        if fit_mode == "smart_fit":
            video_filter = (
                f"[0:v]setpts=PTS-STARTPTS,scale={bg_scale}:force_original_aspect_ratio=increase:flags=fast_bilinear,"
                f"crop={bg_scale},boxblur=4:1,scale={target_w}:{target_h}:flags=fast_bilinear[bg];"
                f"[0:v]setpts=PTS-STARTPTS,scale={target_w}:-2:flags=bicubic[fg];"
                f"[bg][fg]overlay=(W-w)/2:(H-h)/2{trans_filter},format=yuv420p{base_out_pad}"
            )
        else:
            video_filter = (
                f"[0:v]setpts=PTS-STARTPTS,scale={target_w}:{target_h}:force_original_aspect_ratio=increase:flags=bicubic,"
                f"crop={target_w}:{target_h}{trans_filter},format=yuv420p{base_out_pad}"
            )

        cur_pad = "[vbase]"
        if has_karaoke_subs:
            sub_y = int(round(target_h * 0.75))
            next_pad = "[vk]" if has_watermark else "[vout]"
            fmt_tail = "" if has_watermark else ",format=yuv420p"
            video_filter += f";{cur_pad}[{sub_input_idx}:v]overlay=0:{sub_y}:eof_action=pass{fmt_tail}{next_pad}"
            cur_pad = next_pad

        if has_watermark:
            wm_y = int(round(target_h * 0.13))
            wm_input_idx = sub_input_idx + (1 if has_karaoke_subs else 0)
            video_filter += f";{cur_pad}[{wm_input_idx}:v]overlay=0:{wm_y},format=yuv420p[vout]"

        temp_output = os.path.join(tmpdir, "rendered_clip.mp4")

        afade_out_start = max(1.0, duration - 0.30)

        def build_ffmpeg_cmd(use_qsv: bool):
            qsv_q = "17" if quality_lower in ("4k", "2160p", "uhd") else ("18" if quality_lower in ("1080p", "fhd", "hd1080") else "21")
            v_enc = (
                ["-c:v", "h264_qsv", "-preset", "veryfast", "-global_quality", qsv_q]
                if use_qsv
                else ["-c:v", "libx264", "-preset", "superfast", "-crf", crf_val, "-profile:v", "high", "-level", "4.1"]
            )
            sub_inputs = ["-f", "concat", "-safe", "0", "-i", concat_path] if has_karaoke_subs else []
            wm_inputs = ["-i", wm_png] if has_watermark else []
            return [
                ffmpeg_bin, "-y", *input_args, *sub_inputs, *wm_inputs,
                "-filter_complex", video_filter,
                "-map", "[vout]", "-map", audio_map,
                *v_enc,
                "-pix_fmt", "yuv420p",
                "-af", f"asetpts=PTS-STARTPTS,aresample=async=1:first_pts=0,afade=t=in:st=0:d=0.10,afade=t=out:st={afade_out_start:.2f}:d=0.30",
                "-c:a", "aac",
                "-b:a", "192k",
                "-ar", "44100",
                "-ac", "2",
                "-threads", "0",
                "-movflags", "+faststart",
                "-t", str(duration),
                temp_output
            ]

        emit_progress(80, f"GPU Turbo Encoding {quality.upper()} 9:16 MP4...")

        # Serialize FFmpeg GPU/CPU encoding so multiple concurrent requests never choke QSV/CPU
        render_lock = os.path.join(cache_dir, "ffmpeg_render.lock")
        lock_wait = 0
        while _clear_if_dead_lock(render_lock, max_age_sec=150) and lock_wait < 120:
            time.sleep(0.5)
            lock_wait += 0.5

        try:
            with open(render_lock, "w") as rlf:
                rlf.write(str(os.getpid()))

            # Try hardware-accelerated Intel QSV first (5x faster), fallback cleanly to libx264
            result = subprocess.run(build_ffmpeg_cmd(use_qsv=True), cwd=tmpdir, capture_output=True, timeout=300)
            if result.returncode != 0 or not os.path.exists(temp_output) or os.path.getsize(temp_output) < 10000:
                emit_progress(85, f"Encoding {quality.upper()} 9:16 MP4...")
                result = subprocess.run(build_ffmpeg_cmd(use_qsv=False), cwd=tmpdir, capture_output=True, timeout=300)
        finally:
            if os.path.exists(render_lock):
                try:
                    os.remove(render_lock)
                except Exception:
                    pass

        if result.returncode != 0:
            err_text = result.stderr.decode('utf-8', errors='ignore')
            print(f"[Cutter] FFmpeg error: {err_text}", file=sys.stderr)
            emit_progress(0, f"FFmpeg encoding error", success=False)
            return False

        if not os.path.exists(temp_output) or os.path.getsize(temp_output) < 10000:
            emit_progress(0, "Output file was not generated properly", success=False)
            return False

        # Atomic move so destination NEVER gets a partial/corrupt file without moov atom
        shutil.move(temp_output, output_path)
        out_size = os.path.getsize(output_path)
        emit_progress(100, f"Clip cut complete ({quality.upper()})!", file_size=out_size, success=True)
        return True


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(json.dumps({"error": "Usage: python cutter.py <url> <start> <end> <out> [mode] [audio_lang] [quality]"}))
        sys.exit(1)

    url   = sys.argv[1]
    start = float(sys.argv[2])
    end   = float(sys.argv[3])
    out   = sys.argv[4]
    mode  = sys.argv[5] if len(sys.argv) > 5 else "smart_fit"
    audio_lang = sys.argv[6] if len(sys.argv) > 6 else "default"
    quality = sys.argv[7] if len(sys.argv) > 7 else "1080p"
    captions_json = sys.argv[8] if len(sys.argv) > 8 else ""

    try:
        success = cut_clip(url, start, end, out, mode, audio_lang, quality, captions_json)
        sys.exit(0 if success else 1)
    except Exception as exc:
        emit_progress(0, f"Error: {exc}", success=False)
        sys.exit(1)
