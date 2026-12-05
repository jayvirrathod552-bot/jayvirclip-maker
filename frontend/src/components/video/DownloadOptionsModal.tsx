"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Download,
  Subtitles,
  Sparkles,
  Loader2,
  CheckCircle2,
  Maximize2,
  Crop,
  Globe,
} from "lucide-react";

interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

export interface DownloadClipInput {
  id: string;
  title: string;
  youtubeId?: string;
  sourceVideoUrl?: string;
  videoUrl?: string;
  startSeconds?: number;
  endSeconds?: number;
  durationSeconds: number;
  audioLanguage?: string;
  folderName?: string;
  captions?: CaptionWord[];
}

interface DownloadOptionsModalProps {
  clip: DownloadClipInput | null;
  isOpen: boolean;
  fallbackVideoUrl?: string;
  defaultQuality?: "720p" | "1080p" | "4k";
  defaultFitMode?: "smart_fit" | "portrait_fill";
  onClose: () => void;
  onSuccessToast?: (msg: string) => void;
}

export function DownloadOptionsModal({
  clip,
  isOpen,
  fallbackVideoUrl = "",
  defaultQuality = "1080p",
  defaultFitMode = "smart_fit",
  onClose,
  onSuccessToast,
}: DownloadOptionsModalProps) {
  const [quality, setQuality] = useState<"720p" | "1080p" | "4k">(defaultQuality);
  const [includeSubtitles, setIncludeSubtitles] = useState<boolean>(true);
  const [subtitleLang, setSubtitleLang] = useState<string>(clip?.audioLanguage || "auto");
  const [fitMode, setFitMode] = useState<"smart_fit" | "portrait_fill">(defaultFitMode);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [stage, setStage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuality(defaultQuality || "1080p");
      setFitMode(defaultFitMode || "smart_fit");
      if (clip?.audioLanguage) setSubtitleLang(clip.audioLanguage);
    }
  }, [isOpen, defaultQuality, defaultFitMode, clip?.id, clip?.audioLanguage]);

  if (!isOpen || !clip) return null;

  const triggerBrowserDownload = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2500);
    } catch {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleRenderAndDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setError(null);
    setProgress(8);
    setStage("Preparing export settings...");

    try {
      const fullUrl = clip.youtubeId
        ? `https://www.youtube.com/watch?v=${clip.youtubeId}`
        : clip.sourceVideoUrl || fallbackVideoUrl;

      if (!fullUrl) {
        throw new Error("Source video URL not available for rendering.");
      }

      // 1. Fetch fresh subtitles in chosen language if subtitles are enabled
      let finalCaptions: CaptionWord[] = clip.captions || [];
      if (includeSubtitles && clip.youtubeId) {
        setProgress(15);
        setStage("Fetching synced subtitles in selected language...");
        try {
          const subRes = await fetch("/api/subtitles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              youtubeId: clip.youtubeId,
              startSeconds: clip.startSeconds || 0,
              endSeconds: clip.endSeconds || (clip.startSeconds || 0) + 30,
              lang: subtitleLang === "auto" ? (clip.audioLanguage || "hi") : subtitleLang,
            }),
          });
          const subData = await subRes.json();
          if (subData.success && Array.isArray(subData.captions) && subData.captions.length > 0) {
            finalCaptions = subData.captions;
          }
        } catch {
          // fallback to existing clip.captions
        }
      }

      // 2. Render clip with chosen Quality, Fit Mode & Subtitles setting
      setProgress(22);
      setStage(
        includeSubtitles
          ? `Rendering ${quality.toUpperCase()} MP4 with burned-in subtitles...`
          : `Rendering clean ${quality.toUpperCase()} MP4 (no subtitles)...`
      );

      const res = await fetch("/api/cut-clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: fullUrl,
          startSeconds: clip.startSeconds || 0,
          endSeconds: clip.endSeconds || (clip.startSeconds || 0) + 30,
          clipId: clip.id,
          fitMode,
          audioLanguage: clip.audioLanguage || "hi",
          quality,
          forceReCut: false,
          folderName: clip.folderName,
          burnSubtitles: includeSubtitles,
          captions: includeSubtitles ? finalCaptions : [],
        }),
      });

      if (!res.body) throw new Error("No response stream from cutter.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalClipUrl = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.trim()) {
            try {
              const data = JSON.parse(buffer.trim());
              if (data.pct !== undefined) setProgress(data.pct);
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
            if (data.pct !== undefined) setProgress(data.pct);
            if (data.stage) setStage(data.stage);
            if (data.clipUrl) finalClipUrl = data.clipUrl;
            if (data.error) throw new Error(data.error);
          } catch (parseErr: any) {
            if (parseErr?.message && !parseErr.message.includes("JSON")) {
              throw parseErr;
            }
          }
        }
      }

      if (!finalClipUrl) {
        throw new Error("Could not render clip MP4. Please try again.");
      }

      setProgress(100);
      setStage("Download starting...");
      const cleanName = clip.title.replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 40);
      const suffix = includeSubtitles ? `${quality}_sub_9_16.mp4` : `${quality}_clean_9_16.mp4`;
      await triggerBrowserDownload(`${finalClipUrl}?t=${Date.now()}`, `${cleanName}_${suffix}`);

      if (onSuccessToast) {
        onSuccessToast(
          `Downloaded ${quality.toUpperCase()} MP4 ${includeSubtitles ? "with Subtitles" : "(Clean)"}!`
        );
      }
      setTimeout(() => {
        setIsDownloading(false);
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err.message || "Failed to export clip.");
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#090b14] border border-white/10 rounded-3xl shadow-2xl shadow-emerald-950/30 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-white/[0.08] flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-600/25 shrink-0">
              <Download className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white tracking-tight">
                Download Clip Options
              </h2>
              <p className="text-xs text-slate-400 truncate">{clip.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDownloading}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 cursor-pointer transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 text-xs">
          {/* 1. Quality Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>1. Video Quality Select Karein</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: "720p" as const, label: "720p HD", sub: "Fastest" },
                { val: "1080p" as const, label: "1080p FHD", sub: "Best Shorts" },
                { val: "4k" as const, label: "4K UHD", sub: "Ultra Crisp" },
              ].map((q) => (
                <button
                  key={q.val}
                  type="button"
                  disabled={isDownloading}
                  onClick={() => setQuality(q.val)}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    quality === q.val
                      ? "bg-emerald-500/20 border-emerald-400 text-white shadow-lg shadow-emerald-500/15"
                      : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                  }`}
                >
                  <span className="block font-extrabold text-sm">{q.label}</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">{q.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Subtitles Option */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Subtitles className="w-3.5 h-3.5 text-amber-400" />
              <span>2. Subtitles Option (Downloaded Video Me)</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => setIncludeSubtitles(true)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  includeSubtitles
                    ? "bg-amber-400/15 border-amber-400 text-white shadow-lg shadow-amber-500/10"
                    : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-1.5 font-extrabold text-xs text-amber-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>With Subtitles (Karaoke Pill)</span>
                </div>
                <span className="block text-[10px] text-slate-400 mt-1">
                  Web player jaisa Black + Yellow Karaoke Pill video me aayega
                </span>
              </button>

              <button
                type="button"
                disabled={isDownloading}
                onClick={() => setIncludeSubtitles(false)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  !includeSubtitles
                    ? "bg-indigo-500/20 border-indigo-400 text-white"
                    : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                <div className="font-extrabold text-xs text-slate-200">
                  🚫 Without Subtitles
                </div>
                <span className="block text-[10px] text-slate-400 mt-1">
                  Clean video bina text ke download hogi
                </span>
              </button>
            </div>

            {includeSubtitles && (
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2">
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-amber-400" />
                  <span>Subtitle Language:</span>
                </span>
                <select
                  value={subtitleLang}
                  disabled={isDownloading}
                  onChange={(e) => setSubtitleLang(e.target.value)}
                  className="bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="auto">✨ Auto (Match Clip)</option>
                  <option value="hi">🇮🇳 Hindi (हिन्दी)</option>
                  <option value="en">🇺🇸 English</option>
                  <option value="gu">🇮🇳 Gujarati (ગુજરાતી)</option>
                  <option value="mr">🇮🇳 Marathi (मराठी)</option>
                  <option value="ta">🇮🇳 Tamil (தமிழ்)</option>
                  <option value="te">🇮🇳 Telugu (తెలుగు)</option>
                  <option value="bn">🇮🇳 Bengali (বাংলা)</option>
                  <option value="es">🇪🇸 Spanish (Español)</option>
                </select>
              </div>
            )}
          </div>

          {/* 3. Framing Format */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-200">3. 9:16 Framing Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => setFitMode("smart_fit")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  fitMode === "smart_fit"
                    ? "bg-indigo-600/20 border-indigo-400 text-indigo-200 font-bold"
                    : "bg-slate-900/70 border-slate-800 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Smart Fit (Zero Cut)</span>
                </div>
              </button>
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => setFitMode("portrait_fill")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  fitMode === "portrait_fill"
                    ? "bg-indigo-600/20 border-indigo-400 text-indigo-200 font-bold"
                    : "bg-slate-900/70 border-slate-800 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Crop className="w-3.5 h-3.5" />
                  <span>Full Zoom 9:16</span>
                </div>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Progress or Action Button */}
          {isDownloading ? (
            <div className="p-4 rounded-2xl bg-slate-900 border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-300 font-semibold flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>{stage}</span>
                </span>
                <span className="font-mono font-extrabold text-amber-300">{progress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(5, progress)}%` }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleRenderAndDownload}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:opacity-95 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Download className="w-4 h-4" />
              <span>
                Download {quality.toUpperCase()} MP4 {includeSubtitles ? "(With Subtitles)" : "(Clean)"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
