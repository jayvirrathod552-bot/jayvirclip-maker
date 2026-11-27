import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont


def find_font(font_size: int, has_devanagari: bool):
    candidates = (
        [
            "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",
            "/usr/share/fonts/truetype/lohit-devanagari/Lohit-Devanagari.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ]
        if has_devanagari
        else [
            "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",
        ]
    )
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, font_size)
            except Exception:
                pass
    return ImageFont.load_default()


def render_cue_png(out_path: str, words: list[str], active_idx: int, width: int, strip_h: int, scale: float):
    img = Image.new("RGBA", (width, strip_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    has_devanagari = any(any("\u0900" <= ch <= "\u097F" for ch in w) for w in words)
    font_size = int(round(46 * scale))
    pad_x = int(round(24 * scale))
    pad_y = int(round(12 * scale))
    gap = int(round(16 * scale))
    radius = int(round(16 * scale))
    max_row_w = width - int(round(72 * scale))

    font = find_font(font_size, has_devanagari)
    for _ in range(6):
        font = find_font(font_size, has_devanagari)
        boxes = [draw.textbbox((0, 0), w, font=font) for w in words]
        total_w = sum((b[2] - b[0]) + 2 * pad_x for b in boxes) + gap * max(0, len(words) - 1)
        if total_w <= max_row_w or font_size <= int(26 * scale):
            break
        font_size = int(font_size * 0.88)
        pad_x = max(8, int(pad_x * 0.9))
        gap = max(6, int(gap * 0.9))

    boxes = [draw.textbbox((0, 0), w, font=font) for w in words]
    pill_widths = [(b[2] - b[0]) + 2 * pad_x for b in boxes]
    pill_heights = [(b[3] - b[1]) + 2 * pad_y for b in boxes]
    total_w = sum(pill_widths) + gap * max(0, len(words) - 1)

    cur_x = (width - total_w) // 2
    for i, w in enumerate(words):
        pw = pill_widths[i]
        ph = max(pill_heights[i], int(round(font_size + 2 * pad_y)))
        py = (strip_h - ph) // 2
        box = [cur_x, py, cur_x + pw, py + ph]

        if i == active_idx:
            draw.rounded_rectangle(box, radius=radius, fill=(250, 204, 21, 255), outline=(253, 224, 71, 255), width=max(1, int(round(1.5 * scale))))
            txt_color = (0, 0, 0, 255)
        else:
            draw.rounded_rectangle(box, radius=radius, fill=(10, 10, 15, 230), outline=(255, 255, 255, 55), width=max(1, int(round(1.5 * scale))))
            txt_color = (255, 255, 255, 255)

        b = boxes[i]
        tw = b[2] - b[0]
        th = b[3] - b[1]
        tx = cur_x + (pw - tw) // 2 - b[0]
        ty = py + (ph - th) // 2 - b[1]
        draw.text((tx, ty), w, font=font, fill=txt_color)
        cur_x += pw + gap

    img.save(out_path, "PNG")


def main():
    if len(sys.argv) < 5:
        sys.exit(1)
    captions_json = sys.argv[1]
    out_dir = sys.argv[2]
    width = int(sys.argv[3])
    duration = float(sys.argv[4])

    os.makedirs(out_dir, exist_ok=True)
    scale = width / 1080.0
    strip_h = int(round(190 * scale))
    if strip_h % 2 != 0:
        strip_h += 1

    with open(captions_json, "r", encoding="utf-8") as f:
        captions = json.load(f)
    if not isinstance(captions, list) or not captions:
        sys.exit(1)

    blank_path = os.path.join(out_dir, "blank.png")
    Image.new("RGBA", (width, strip_h), (0, 0, 0, 0)).save(blank_path, "PNG")

    cues = []
    for c in range(0, len(captions), 3):
        chunk = [x for x in captions[c:c + 3] if str(x.get("word", "")).strip()]
        if not chunk:
            continue
        words = [str(x.get("word", "")).strip() for x in chunk]
        for a, item in enumerate(chunk):
            s = max(0.0, float(item.get("start", 0.0)))
            e = float(item.get("end", s + 0.35))
            if e <= s:
                e = s + 0.35
            if s >= duration:
                continue
            e = min(e, duration)
            cues.append((s, e, words, a))

    if not cues:
        sys.exit(1)

    ff_lines = ["ffconcat version 1.0"]
    cursor = 0.0
    cue_idx = 0
    for i, (s, e, words, active_idx) in enumerate(cues):
        s = max(cursor, s)
        if i + 1 < len(cues):
            next_s = cues[i + 1][0]
            if next_s > s:
                e = min(e, next_s)
        if e <= s + 0.04:
            continue

        gap_dur = s - cursor
        if gap_dur > 0.015:
            ff_lines.append("file 'blank.png'")
            ff_lines.append(f"duration {gap_dur:.3f}")
            cursor = s

        cue_idx += 1
        cue_file = f"cue_{cue_idx:04d}.png"
        render_cue_png(os.path.join(out_dir, cue_file), words, active_idx, width, strip_h, scale)
        ff_lines.append(f"file '{cue_file}'")
        ff_lines.append(f"duration {e - cursor:.3f}")
        cursor = e

    if cursor < duration:
        ff_lines.append("file 'blank.png'")
        ff_lines.append(f"duration {duration - cursor:.3f}")
    ff_lines.append("file 'blank.png'")

    with open(os.path.join(out_dir, "subs.ffconcat"), "w", encoding="utf-8") as f:
        f.write("\n".join(ff_lines) + "\n")
    print(f"OK:{cue_idx}")


if __name__ == "__main__":
    main()
