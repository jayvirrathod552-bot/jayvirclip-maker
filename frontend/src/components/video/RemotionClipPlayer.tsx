"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Play, 
  Pause, 
  Download, 
  Sparkles, 
  X, 
  Share2, 
  Volume2, 
  VolumeX, 
  Film, 
  Check, 
  Flame, 
  Scissors, 
  Loader2, 
  Maximize2,
  Subtitles,
  RefreshCw,
  Edit3,
  Sliders,
  CheckCircle2,
  Clock,
  Crop,
  Layers,
  ArrowRight
} from "lucide-react";

interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

interface RemotionClipPlayerProps {
  clip: {
    id: string;
    title: string;
    hook: string;
    viralScore: number;
    hookScore?: number;
    flowScore?: number;
    trendScore?: number;
    explanation?: string;
    socialCaption?: string;
    hashtags?: string[];
    audioLanguage?: string;
    audioLanguageName?: string;
    youtubeViralChance?: number;
    youtubeViralReason?: string;
    seriesPart?: number;
    totalParts?: number;
    partBadge?: string;
    cliffhangerTeaser?: string;
    startTime: string;
    endTime: string;
    startSeconds?: number;
    endSeconds?: number;
    durationSeconds?: number;
    youtubeId?: string;
    folderName?: string;
    videoTitle?: string;
    thumbnailUrl?: string;
    videoUrl?: string;
    sourceVideoUrl?: string;
    captions?: CaptionWord[];
    momentBadge?: string;
    momentType?: string;
    momentColor?: string;
    hookQuote?: string;
    climaxQuote?: string;
    speechSpeed?: number;
  };
  onClose?: () => void;
  onClipUpdated?: (updatedClip: any) => void;
  initialTab?: "watch" | "edit";
}

function secToMinSec(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function parseMinSecToSec(timeStr: string): number {
  const trimmed = timeStr.trim();
  if (trimmed.includes(":")) {
    const parts = trimmed.split(":").map(Number);
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return parts[0] * 60 + parts[1];
    }
  }
  const n = parseFloat(trimmed);
  return isNaN(n) ? 0 : n;
}

export const RemotionClipPlayer: React.FC<RemotionClipPlayerProps> = ({ 
  clip, 
  onClose,
  onClipUpdated,
  initialTab = "watch"
}) => {
  const [playerTab, setPlayerTab] = useState<"watch" | "edit">(initialTab);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(clip.videoUrl);
  const [isCutting, setIsCutting] = useState(false);
  const [cutProgress, setCutProgress] = useState(10);
  const [cutStage, setCutStage] = useState("Starting fast video slicer...");
  const [fitMode, setFitMode] = useState<"smart_fit" | "portrait_fill">("smart_fit");
  const [quality, setQuality] = useState<"720p" | "1080p" | "4k">("1080p");
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [subtitleLang, setSubtitleLang] = useState<string>(clip.audioLanguage || "auto");
  const [activeCaptions, setActiveCaptions] = useState<CaptionWord[]>(clip.captions || []);
  const [isFetchingSubtitles, setIsFetchingSubtitles] = useState(false);
  const [cutEtaText, setCutEtaText] = useState<string>("~12s left");
  const [currentPlaybackSecond, setCurrentPlaybackSecond] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string>("Preparing Download...");
  const [cutError, setCutError] = useState<string | null>(null);
  const [videoLoadError, setVideoLoadError] = useState(false);

  // Editable fields state
  const [editTitle, setEditTitle] = useState(clip.title);
  const [editHook, setEditHook] = useState(clip.hook);
  const [editStartSec, setEditStartSec] = useState<number>(clip.startSeconds || 0);
  const [editEndSec, setEditEndSec] = useState<number>(clip.endSeconds || (clip.startSeconds || 0) + 45);
  const [editStartTimeStr, setEditStartTimeStr] = useState(clip.startTime || secToMinSec(clip.startSeconds || 0));
  const [editEndTimeStr, setEditEndTimeStr] = useState(clip.endTime || secToMinSec(clip.endSeconds || 45));

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cutAttemptedRef = useRef(false);
  const lastSecondRef = useRef(0);
  const cutStartTimeRef = useRef<number>(Date.now());

  const durationSec = Math.max(5, editEndSec - editStartSec);
  const captions = activeCaptions && activeCaptions.length > 0 ? activeCaptions : (clip.captions || []);

  const handleChangeSubtitleLanguage = async (lang: string) => {
    setSubtitleLang(lang);
    setShowSubtitles(true);
    if (!clip.youtubeId) return;
    setIsFetchingSubtitles(true);
    try {
      const res = await fetch("/api/subtitles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          youtubeId: clip.youtubeId,
          startSeconds: editStartSec,
          endSeconds: editEndSec,
          lang,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.captions) && data.captions.length > 0) {
        setActiveCaptions(data.captions);
      }
    } catch (e) {
      console.warn("Subtitle language fetch error:", e);
    } finally {
      setIsFetchingSubtitles(false);
    }
  };

  // Reliable Blob Download — burns Karaoke Pill subtitles if Subtitles: ON is active!
  const handleDownload = async () => {
    if (!videoUrl) return;
    setIsDownloading(true);
    setDownloadStatus("Preparing Download...");
    try {
      let downloadTargetUrl = videoUrl;
      const captionsToBurn = activeCaptions.length > 0 ? activeCaptions : captions;

      if (showSubtitles && captionsToBurn.length > 0) {
        const fullUrl = clip.youtubeId
          ? `https://www.youtube.com/watch?v=${clip.youtubeId}`
          : clip.sourceVideoUrl || clip.videoUrl;

        if (fullUrl) {
          setDownloadStatus("Rendering Karaoke Subtitles...");
          const cutRes = await fetch("/api/cut-clip", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              videoUrl: fullUrl,
              startSeconds: editStartSec,
              endSeconds: editEndSec,
              clipId: clip.id,
              fitMode,
              audioLanguage: clip.audioLanguage || "default",
              quality,
              forceReCut: false,
              folderName: clip.folderName,
              burnSubtitles: true,
              captions: captionsToBurn,
            }),
          });
          if (cutRes.body) {
            const reader = cutRes.body.getReader();
            const decoder = new TextDecoder();
            let buf = "";
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split("\n");
              buf = lines.pop() || "";
              for (const line of lines) {
                if (!line.trim()) continue;
                try {
                  const data = JSON.parse(line);
                  if (typeof data.pct === "number") {
                    setDownloadStatus(`Rendering Subtitles (${data.pct}%)...`);
                  }
                  if (data.success && data.clipUrl) {
                    downloadTargetUrl = data.clipUrl;
                  }
                } catch {}
              }
            }
          }
        }
      }

      setDownloadStatus("Downloading MP4...");
      const subSuffix = showSubtitles && captionsToBurn.length > 0 ? "_sub" : "";
      const filename = `${(editTitle || clip.title).replace(/[^a-zA-Z0-9_-]/g, "_")}_${quality}${subSuffix}_9_16.mp4`;
      const res = await fetch(downloadTargetUrl);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      window.open(videoUrl, "_blank");
    } finally {
      setIsDownloading(false);
      setDownloadStatus("Preparing Download...");
    }
  };

  // Trigger real FFmpeg cut with live progress streaming
  const handleCutRealVideo = async (force: boolean = false, customStart?: number, customEnd?: number) => {
    if (isCutting) return;
    setIsCutting(true);
    setCutError(null);
    setVideoLoadError(false);
    setCutProgress(12);
    cutStartTimeRef.current = Date.now();
    setCutEtaText(`~${Math.max(5, Math.round(durationSec * 0.25))}s left`);
    setCutStage(`Connecting to high-speed cutter (${quality.toUpperCase()})...`);

    const finalStart = customStart !== undefined ? customStart : editStartSec;
    const finalEnd = customEnd !== undefined ? customEnd : editEndSec;

    let finalClipUrl = "";

    try {
      const fullUrl = clip.youtubeId 
        ? `https://www.youtube.com/watch?v=${clip.youtubeId}` 
        : clip.sourceVideoUrl || clip.videoUrl;

      if (!fullUrl) {
        throw new Error("Video source URL not found.");
      }

      const res = await fetch("/api/cut-clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: fullUrl,
          startSeconds: finalStart,
          endSeconds: finalEnd,
          clipId: clip.id,
          fitMode,
          audioLanguage: clip.audioLanguage || "default",
          quality,
          forceReCut: force,
          folderName: clip.folderName,
          captions: captions,
        }),
      });

      if (!res.body) {
        throw new Error("Cannot stream cut response.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.trim()) {
            try {
              const data = JSON.parse(buffer.trim());
              if (data.pct !== undefined) setCutProgress(data.pct);
              if (data.stage) setCutStage(data.stage);
              if (data.clipUrl) finalClipUrl = data.clipUrl;
            } catch {}
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const data = JSON.parse(trimmed);
            if (data.pct !== undefined) {
              setCutProgress(data.pct);
              if (data.pct > 15 && data.pct < 100) {
                const elapsed = (Date.now() - cutStartTimeRef.current) / 1000;
                const rem = Math.max(1, Math.round((elapsed / data.pct) * (100 - data.pct)));
                setCutEtaText(rem >= 60 ? `~${Math.floor(rem / 60)}m ${rem % 60}s left` : `~${rem}s left`);
              } else if (data.pct >= 100) {
                setCutEtaText("Done!");
              }
            }
            if (data.stage) setCutStage(data.stage);
            if (data.clipUrl) finalClipUrl = data.clipUrl;
            if (data.error) setCutError(data.error);
          } catch {}
        }
      }

      const defaultPath = clip.folderName ? `/clips/${clip.folderName}/${clip.id}_9_16.mp4` : `/clips/${clip.id}_9_16.mp4`;
      const resolvedUrl = `${finalClipUrl || defaultPath}${force ? `?t=${Date.now()}` : ""}`;
      
      setVideoUrl(resolvedUrl);
      setCutProgress(100);
      setCutStage(`Cut complete (${quality.toUpperCase()})!`);

      const updatedClipData = {
        ...clip,
        title: editTitle,
        hook: editHook,
        startTime: secToMinSec(finalStart),
        endTime: secToMinSec(finalEnd),
        startSeconds: finalStart,
        endSeconds: finalEnd,
        durationSeconds: Math.round(finalEnd - finalStart),
        videoUrl: resolvedUrl,
      };

      if (onClipUpdated) {
        onClipUpdated(updatedClipData);
      }
      setPlayerTab("watch");
    } catch (err: any) {
      console.error("Cut video error:", err);
      setCutError(err.message || "Failed to cut video.");
      // Do NOT set fake fallbackUrl that doesn't exist on disk!
      setIsCutting(false);
    } finally {
      setIsCutting(false);
    }
  };

  // Auto-start real cut as soon as modal opens if not already cut!
  useEffect(() => {
    if (!videoUrl && !cutAttemptedRef.current) {
      cutAttemptedRef.current = true;
      handleCutRealVideo(false);
    }
  }, [videoUrl]);

  // Auto-fetch captions if clip didn't have captions attached yet
  useEffect(() => {
    if ((!activeCaptions || activeCaptions.length === 0) && clip.youtubeId) {
      handleChangeSubtitleLanguage(clip.audioLanguage || "auto");
    }
  }, [clip.id]);

  // Find active caption word based on current playback time
  let activeWordIndex = -1;
  for (let i = 0; i < captions.length; i++) {
    if (currentPlaybackSecond >= captions[i].start && currentPlaybackSecond <= captions[i].end) {
      activeWordIndex = i;
      break;
    }
    if (currentPlaybackSecond > captions[i].end) {
      activeWordIndex = i;
    }
  }
  if (activeWordIndex === -1 && captions.length > 0 && currentPlaybackSecond < captions[0].start) {
    activeWordIndex = 0;
  }

  const chunkLength = 3;
  const currentChunkStart = activeWordIndex >= 0 
    ? Math.max(0, Math.min(Math.max(0, captions.length - chunkLength), activeWordIndex - 1))
    : 0;
  const currentChunk = captions.slice(currentChunkStart, currentChunkStart + chunkLength);

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Handle trim changes with auto string sync
  const updateStartSec = (newSec: number) => {
    const clamped = Math.max(0, Math.min(newSec, editEndSec - 5));
    setEditStartSec(clamped);
    setEditStartTimeStr(secToMinSec(clamped));
  };

  const updateEndSec = (newSec: number) => {
    const clamped = Math.max(editStartSec + 5, newSec);
    setEditEndSec(clamped);
    setEditEndTimeStr(secToMinSec(clamped));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[94vh]">
        
        {/* Left Side: 9:16 Vertical Video Frame */}
        <div className="flex-1 bg-black flex flex-col items-center justify-center p-3 sm:p-5 min-h-[460px] md:min-h-[600px] relative">
          
          {/* Top Controls: Mode, Quality & Status */}
          <div className="absolute top-4 left-4 right-4 z-40 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/80 border border-slate-800 backdrop-blur-md">
              <div className="px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                <span>{videoUrl ? `9:16 MP4 Cut Ready (${quality.toUpperCase()})` : `Cutting... ${cutProgress}%`}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/80 border border-slate-800 backdrop-blur-md text-[10px] text-slate-300 font-medium px-2.5 py-1">
              <Maximize2 className="w-3 h-3 text-emerald-400" />
              <span>{fitMode === "smart_fit" ? "Smart Fit (Zero Cut)" : "Full Zoom 9:16"}</span>
            </div>
          </div>

          {/* 9:16 Vertical Player Container */}
          <div className="relative aspect-[9/16] w-full max-w-[310px] rounded-2xl overflow-hidden shadow-2xl border-2 border-indigo-500/30 bg-[#07080e] flex items-center justify-center">
            
            {/* Condition 1: Real Cut MP4 File Ready */}
            {videoUrl ? (
              <div 
                className="relative w-full h-full flex items-center justify-center bg-black cursor-pointer group"
                onClick={togglePlayPause}
              >
                <video
                  ref={videoRef}
                  key={videoUrl}
                  src={videoUrl}
                  controls
                  preload="auto"
                  playsInline
                  autoPlay
                  loop
                  muted={isMuted}
                  className="w-full h-full object-cover"
                  onTimeUpdate={(e) => {
                    if (!showSubtitles) return;
                    const t = e.currentTarget.currentTime;
                    if (Math.abs(t - lastSecondRef.current) >= 0.15) {
                      lastSecondRef.current = t;
                      setCurrentPlaybackSecond(parseFloat(t.toFixed(2)));
                    }
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onCanPlay={(e) => {
                    const vid = e.currentTarget;
                    setVideoLoadError(false);
                    vid.play().catch(() => {
                      vid.muted = true;
                      setIsMuted(true);
                      vid.play();
                    });
                  }}
                  onError={() => {
                    setVideoLoadError(true);
                  }}
                />

                {/* Play/Pause overlay icon when paused */}
                {!isPlaying && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none transition-all">
                    <div className="w-14 h-14 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-2xl scale-110">
                      <Play className="w-6 h-6 ml-1" />
                    </div>
                  </div>
                )}

                {/* Subtitles Overlay (Centered in bottom blurred safe zone for Shorts & Reels) */}
                {showSubtitles && currentChunk.length > 0 && (
                  <div className="absolute bottom-[16%] left-3 right-3 z-30 text-center flex flex-wrap items-center justify-center gap-1.5 px-2 pointer-events-none">
                    {currentChunk.map((cap, i) => {
                      const isActive = currentPlaybackSecond >= cap.start && currentPlaybackSecond <= cap.end;
                      return (
                        <span
                          key={i}
                          className={`inline-block px-2 py-0.5 rounded-lg text-sm sm:text-base font-black uppercase tracking-wide transition-all duration-150 ${
                            isActive
                              ? "bg-amber-400 text-black scale-105 shadow-lg shadow-amber-400/50"
                              : "bg-black/75 text-white backdrop-blur-sm"
                          }`}
                        >
                          {cap.word}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Video load error retry */}
                {videoLoadError && (
                  <div className="absolute inset-0 bg-black/92 p-5 flex flex-col items-center justify-center text-center space-y-3 z-30 animate-in fade-in">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Scissors className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="space-y-1 max-w-xs">
                      <p className="text-sm font-bold text-white">Clip MP4 Needs Rendering</p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        The video file was not ready or interrupted. Click below to render this 9:16 clip now.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVideoLoadError(false);
                          handleCutRealVideo(true);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30 transition-all"
                      >
                        <Scissors className="w-4 h-4" />
                        <span>⚡ Cut & Render Clip Now</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVideoUrl(`${videoUrl}?t=${Date.now()}`);
                          setVideoLoadError(false);
                        }}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Retry loading current file"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Condition 2: Fast Cutting Progress Screen with Live % */
              <div className="relative w-full h-full flex flex-col items-center justify-center bg-slate-950 p-6 text-center select-none">
                {clip.thumbnailUrl && (
                  <img
                    src={clip.thumbnailUrl}
                    alt={clip.title}
                    className="absolute inset-0 w-full h-full object-cover scale-135 blur-[32px] opacity-25 pointer-events-none"
                  />
                )}
                
                <div className="relative z-10 space-y-4 max-w-[260px] w-full">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center mx-auto shadow-2xl">
                    <Scissors className="w-7 h-7 text-indigo-400 animate-pulse" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white flex items-center justify-center gap-2">
                      <span>Cutting Real 9:16 Short</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold border border-indigo-500/30">
                        {cutProgress}%
                      </span>
                    </h4>
                    <p className="text-[11px] text-amber-300 font-mono font-bold">
                      ⏱️ {cutEtaText}
                    </p>
                    <p className="text-xs text-indigo-300 font-mono">
                      Segment: {secToMinSec(editStartSec)} - {secToMinSec(editEndSec)} ({durationSec}s)
                    </p>
                    <p className="text-[11px] text-slate-400 animate-pulse">
                      {cutStage}
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden p-0.5 border border-slate-700/80">
                    <div 
                      className="bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 h-full rounded-full transition-all duration-300 shadow-sm"
                      style={{ width: `${cutProgress}%` }}
                    />
                  </div>

                  {cutError && (
                    <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-300">
                      <span>{cutError}</span>
                      <button
                        onClick={() => handleCutRealVideo(true)}
                        className="mt-2 block w-full py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer"
                      >
                        Retry Cut
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Tabbed Controls (Watch & Preview vs Edit & Re-Trim) */}
        <div className="w-full md:w-[420px] bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto max-h-[50vh] md:max-h-[94vh]">
          
          <div className="space-y-4">
            {/* Header: Tabs & Close */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              {/* Tab Switcher: Watch vs Edit */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPlayerTab("watch")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    playerTab === "watch"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Watch & Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerTab("edit")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    playerTab === "edit"
                      ? "bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold shadow-md shadow-amber-500/30"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>✏️ Edit & Re-Trim</span>
                </button>
              </div>

              {onClose && (
                <button 
                  onClick={onClose}
                  className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* TAB 1: WATCH & PREVIEW */}
            {playerTab === "watch" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Part & Viral Badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  {clip.folderName && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-[10px] font-semibold" title={`Saved in public/clips/${clip.folderName}/`}>
                      <span>📁 clips/{clip.folderName}/</span>
                    </div>
                  )}
                  {clip.partBadge && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[10px] font-black uppercase tracking-wide">
                      <span>{clip.partBadge}</span>
                    </div>
                  )}
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-black">
                    <span>🚀 {clip.youtubeViralChance || 95}% YT Viral</span>
                  </div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-black/80 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span>Score: {clip.viralScore}</span>
                  </div>
                </div>

                {/* Title & Hook */}
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-white tracking-tight leading-snug">
                    {editTitle}
                  </h3>
                  <p className="text-xs text-indigo-400 font-semibold bg-indigo-950/40 border border-indigo-500/30 p-2 rounded-xl">
                    Viral Hook: &ldquo;{editHook}&rdquo;
                  </p>
                </div>

                {/* Cliffhanger Curiosity Loop Teaser */}
                {clip.cliffhangerTeaser && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1 text-amber-400 text-[11px]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Multi-Part Suspense Teaser:</span>
                    </div>
                    <p className="text-[11px] leading-relaxed font-medium">{clip.cliffhangerTeaser}</p>
                  </div>
                )}

                {/* YouTube Algorithm Prediction */}
                <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/40 text-xs space-y-1">
                  <div className="flex items-center justify-between text-indigo-300 font-bold">
                    <span className="flex items-center gap-1.5 text-[11px]">
                      <span>📈 YouTube Shorts Algorithm</span>
                    </span>
                    <span className="text-emerald-400 font-mono font-black text-xs">
                      {clip.youtubeViralChance || 95}% High Probability
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {clip.youtubeViralReason || "0-3s high-curiosity hook + cliffhanger retention viewer ko 85%+ completion aur next part tak push karega."}
                  </p>
                </div>

                {/* Video Parameters Pill */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                  <div className="text-slate-400">
                    <span className="block text-[10px] text-slate-500">Timeline</span>
                    <span className="text-emerald-400 font-mono font-bold">{secToMinSec(editStartSec)} - {secToMinSec(editEndSec)}</span>
                  </div>
                  <div className="text-slate-400">
                    <span className="block text-[10px] text-slate-500">Duration</span>
                    <span className="text-slate-200 font-mono font-bold">{durationSec}s</span>
                  </div>
                  <div className="text-slate-400">
                    <span className="block text-[10px] text-slate-500">Quality Output</span>
                    <span className="text-amber-400 font-bold uppercase">{quality} (HD)</span>
                  </div>
                  <div className="text-slate-400">
                    <span className="block text-[10px] text-slate-500">Framing Format</span>
                    <span className="text-indigo-400 font-medium">{fitMode === "smart_fit" ? "Smart Fit (Zero Cut)" : "Full Zoom 9:16"}</span>
                  </div>
                </div>

                {/* Subtitles & Audio Toggles */}
                <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Subtitles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Subtitles mode:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSubtitles(!showSubtitles)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        showSubtitles
                          ? "bg-amber-400 text-black font-bold shadow-md shadow-amber-400/30"
                          : "bg-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {showSubtitles ? "Subtitles: ON (Karaoke)" : "Subtitles: OFF (Clean)"}
                    </button>
                  </div>

                  {/* Multi-Language Subtitle Selector */}
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                      <span>🌐 Subtitle Language:</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isFetchingSubtitles && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />}
                      <select
                        value={subtitleLang}
                        onChange={(e) => handleChangeSubtitleLanguage(e.target.value)}
                        className="bg-slate-950 border border-slate-700/80 text-slate-200 text-[11px] font-semibold rounded-lg px-2 py-1 focus:outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="auto">✨ Auto (Match Clip)</option>
                        <option value="hi">🇮🇳 Hindi (हिन्दी)</option>
                        <option value="en">🇺🇸 English</option>
                        <option value="gu">🇮🇳 Gujarati (ગુજરાતી)</option>
                        <option value="mr">🇮🇳 Marathi (मराठी)</option>
                        <option value="ta">🇮🇳 Tamil (தமிழ்)</option>
                        <option value="te">🇮🇳 Telugu (తెలుగు)</option>
                        <option value="bn">🇮🇳 Bengali (বাংলা)</option>
                        <option value="pa">🇮🇳 Punjabi (ਪੰਜਾਬੀ)</option>
                        <option value="es">🇪🇸 Spanish (Español)</option>
                        <option value="fr">🇫🇷 French (Français)</option>
                        <option value="de">🇩🇪 German (Deutsch)</option>
                        <option value="ar">🇸🇦 Arabic (العربية)</option>
                        <option value="ja">🇯🇵 Japanese (日本語)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <span>Audio sound:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (videoRef.current) videoRef.current.muted = !isMuted;
                        setIsMuted(!isMuted);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        !isMuted
                          ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 font-semibold"
                          : "bg-slate-800 text-rose-300 border border-slate-700"
                      }`}
                    >
                      {!isMuted ? "Sound: ON" : "Muted"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: EDIT & RE-TRIM CLIP */}
            {playerTab === "edit" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Live Clip Editor & Trimmer</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Yahan se aap timing, headline, hook aur video quality customize karke real-time re-cut kar sakte hain (30s se 3 min tak).
                  </p>
                </div>

                {/* 1. Title & Hook Editing */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <span>Clip Title / Headline</span>
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <span>Viral Hook Caption (0-3s)</span>
                    </label>
                    <input
                      type="text"
                      value={editHook}
                      onChange={(e) => setEditHook(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* 2. Precision Video Trimming (Start & End Time) */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Clip Trim Timings (30s se 3 Min)</span>
                    </label>
                    <span className="text-xs font-mono font-bold text-amber-300 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30">
                      Duration: {durationSec}s {durationSec >= 60 ? `(${Math.floor(durationSec / 60)}m ${durationSec % 60}s)` : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Start Time Control */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-slate-400 font-semibold block">▶ Start Time (MM:SS)</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateStartSec(editStartSec - 5)}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer font-mono"
                        >
                          -5s
                        </button>
                        <input
                          type="text"
                          value={editStartTimeStr}
                          onChange={(e) => {
                            setEditStartTimeStr(e.target.value);
                            const parsed = parseMinSecToSec(e.target.value);
                            if (parsed < editEndSec) setEditStartSec(parsed);
                          }}
                          className="w-full text-center px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => updateStartSec(editStartSec + 5)}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer font-mono"
                        >
                          +5s
                        </button>
                      </div>
                    </div>

                    {/* End Time Control */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-slate-400 font-semibold block">⏹ End Time (MM:SS)</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateEndSec(editEndSec - 5)}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer font-mono"
                        >
                          -5s
                        </button>
                        <input
                          type="text"
                          value={editEndTimeStr}
                          onChange={(e) => {
                            setEditEndTimeStr(e.target.value);
                            const parsed = parseMinSecToSec(e.target.value);
                            if (parsed > editStartSec) setEditEndSec(parsed);
                          }}
                          className="w-full text-center px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => updateEndSec(editEndSec + 5)}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer font-mono"
                        >
                          +5s
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Quality & Resolution Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-white flex items-center justify-between">
                    <span>Export Quality Option:</span>
                    <span className="text-[10px] text-amber-300 font-mono uppercase">{quality} (Optimal Bitrate)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "720p", label: "720p HD", desc: "Fast & Light" },
                      { key: "1080p", label: "1080p Full HD", desc: "Recommended" },
                      { key: "4k", label: "4K Ultra", desc: "Max Crisp" },
                    ].map((q) => (
                      <button
                        key={q.key}
                        type="button"
                        onClick={() => setQuality(q.key as any)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          quality === q.key
                            ? "bg-indigo-600 text-white border-indigo-500 shadow-md font-bold"
                            : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <span className="block text-xs">{q.label}</span>
                        <span className="block text-[9px] opacity-75">{q.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Framing Mode Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-white">9:16 Framing Format:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFitMode("smart_fit")}
                      className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                        fitMode === "smart_fit"
                          ? "bg-emerald-600/20 text-emerald-300 border-emerald-500/50 font-semibold"
                          : "bg-slate-950 text-slate-400 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs">
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Smart Fit (Zero Cut)</span>
                      </div>
                      <span className="block text-[9px] text-slate-400 mt-0.5">Poora video dikhega bina kuch kate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFitMode("portrait_fill")}
                      className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                        fitMode === "portrait_fill"
                          ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/50 font-semibold"
                          : "bg-slate-950 text-slate-400 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs">
                        <Crop className="w-3.5 h-3.5" />
                        <span>Full Zoom 9:16</span>
                      </div>
                      <span className="block text-[9px] text-slate-400 mt-0.5">Screen fill karega vertically</span>
                    </button>
                  </div>
                </div>

                {/* Save & Re-Cut Action Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleCutRealVideo(true)}
                    disabled={isCutting}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:opacity-95 text-black font-extrabold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isCutting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-black" />
                        <span>Re-Cutting Video ({cutProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Scissors className="w-4 h-4 text-black" />
                        <span>💾 Save & Re-Cut 9:16 Video ({durationSec}s • {quality.toUpperCase()})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons Footer: Download & Share */}
          <div className="space-y-2.5 pt-4 border-t border-slate-800 mt-4">
            {videoUrl ? (
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer text-center disabled:opacity-50"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{downloadStatus}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>
                      Download Cut 9:16 MP4 ({quality.toUpperCase()} {showSubtitles ? "• With Subtitles" : "• Clean"})
                    </span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => handleCutRealVideo(false)}
                disabled={isCutting}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-indigo-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer disabled:opacity-50"
              >
                {isCutting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Cutting {cutProgress}%...</span>
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4 text-emerald-300" />
                    <span>Cut Real 9:16 MP4 ({quality.toUpperCase()})</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => {
                const fullText = `${editTitle}\n\n${editHook}\n\n${(clip.hashtags || ["#viral", "#shorts", "#trending", "#reels"]).join(" ")}`;
                navigator.clipboard?.writeText(fullText);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied Post & Tags to Clipboard!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Viral Title & Hashtags</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
