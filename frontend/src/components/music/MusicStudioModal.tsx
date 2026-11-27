"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Music,
  Search,
  Volume2,
  VolumeX,
  Play,
  Pause,
  X,
  Sparkles,
  CheckCircle2,
  Loader2,
  Scissors,
  Check,
  Disc,
  Headphones,
  Sliders,
  ExternalLink
} from "lucide-react";

interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

interface ClipItem {
  id: string;
  title: string;
  hook: string;
  viralScore: number;
  hookScore?: number;
  flowScore?: number;
  trendScore?: number;
  youtubeViralChance?: number;
  youtubeViralReason?: string;
  seriesPart?: number;
  totalParts?: number;
  partBadge?: string;
  cliffhangerTeaser?: string;
  explanation: string;
  socialCaption?: string;
  hashtags?: string[];
  audioLanguage?: string;
  audioLanguageName?: string;
  startTime: string;
  endTime: string;
  startSeconds?: number;
  endSeconds?: number;
  durationSeconds: number;
  aspectRatio: "9:16";
  youtubeId?: string;
  folderName?: string;
  videoTitle?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  captions?: CaptionWord[];
  momentBadge?: string;
  momentType?: "reveal" | "action" | "pricing" | "warning" | "hack" | "climax" | "general";
  momentColor?: string;
  hookQuote?: string;
  climaxQuote?: string;
  speechSpeed?: number;
}

interface MusicStudioModalProps {
  clip: ClipItem | null;
  isOpen: boolean;
  onClose: () => void;
  onClipUpdated?: (updatedClip: ClipItem) => void;
}

interface SongItem {
  videoId: string;
  title: string;
  artist: string;
  duration?: string;
  thumbnailUrl?: string;
}

const CURATED_PRESETS = [
  { label: "☕ Lo-Fi Chill", query: "Lofi chill beats", desc: "Smooth relaxing study & talk vibe" },
  { label: "⚡ Phonk Drift", query: "Phonk drift music beat", desc: "High octane adrenaline bass" },
  { label: "🎬 Cinematic Drama", query: "Hans Zimmer cinematic drama", desc: "Suspense & emotional turning point" },
  { label: "🔥 Viral TikTok Beat", query: "Viral TikTok background beat", desc: "Trending social media groove" },
  { label: "🎹 Sad Emotional Piano", query: "Emotional sad piano story", desc: "Reflective storytelling mood" },
  { label: "🎸 Upbeat Indie Pop", query: "Upbeat positive acoustic background", desc: "Joyful high-retention energy" },
];

export function MusicStudioModal({
  clip,
  isOpen,
  onClose,
  onClipUpdated,
}: MusicStudioModalProps) {
  const [selectedSong, setSelectedSong] = useState<SongItem | null>(null);
  const [bgmVolume, setBgmVolume] = useState<number>(0.22);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<SongItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [renderStage, setRenderStage] = useState<string>("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsRendering(false);
      setRenderProgress(0);
      setRenderError(null);
      // Pre-load trending music
      handleSearch("Lofi chill beats");
    }
  }, [isOpen, clip?.id]);

  if (!isOpen || !clip) return null;

  const handleSearch = async (query: string) => {
    const q = query.trim();
    if (!q) return;
    setIsSearching(true);
    try {
      const res = await fetch("/api/ytmusic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "search", query: q }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.songs)) {
        setSearchResults(data.songs);
      }
    } catch (e) {
      console.warn("YT Music search failed:", e);
    } finally {
      setIsSearching(false);
    }
  };

  const handleApplyMusicAndRender = async () => {
    if (isRendering) return;
    setIsRendering(true);
    setRenderError(null);
    setRenderProgress(10);
    setRenderStage("Connecting to high-speed audio mixing engine...");

    try {
      const fullUrl = clip.youtubeId
        ? `https://www.youtube.com/watch?v=${clip.youtubeId}`
        : clip.videoUrl;

      if (!fullUrl) throw new Error("Video source URL not found.");

      const res = await fetch("/api/cut-clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: fullUrl,
          startSeconds: clip.startSeconds || 0,
          endSeconds: clip.endSeconds || (clip.startSeconds || 0) + 30,
          clipId: clip.id,
          fitMode: "smart_fit",
          audioLanguage: clip.audioLanguage || "default",
          quality: "1080p",
          forceReCut: true,
          folderName: clip.folderName,
          bgmSong: selectedSong?.videoId || "",
          bgmVolume: bgmVolume,
        }),
      });

      if (!res.body) throw new Error("Stream disconnected from cutter.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let newClipUrl = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.trim()) {
            try {
              const data = JSON.parse(buffer.trim());
              if (data.clipUrl) newClipUrl = data.clipUrl;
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
            if (data.pct !== undefined) setRenderProgress(data.pct);
            if (data.stage) setRenderStage(data.stage);
            if (data.clipUrl) newClipUrl = data.clipUrl;
          } catch {}
        }
      }

      const defaultPath = clip.folderName
        ? `/clips/${clip.folderName}/${clip.id}_9_16.mp4`
        : `/clips/${clip.id}_9_16.mp4`;
      const finalUrl = `${newClipUrl || defaultPath}?t=${Date.now()}`;

      const updatedClip: ClipItem = {
        ...clip,
        videoUrl: finalUrl,
      };

      if (onClipUpdated) onClipUpdated(updatedClip);

      setRenderProgress(100);
      setRenderStage("Music mixed and clip rendered successfully!");
      setTimeout(() => {
        setIsRendering(false);
        onClose();
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setRenderError(err.message || "Failed to mix audio and cut clip.");
      setIsRendering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-[#090b14] border border-white/10 rounded-3xl shadow-2xl shadow-purple-950/40 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="p-5 border-b border-white/[0.08] flex items-center justify-between bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-purple-600 flex items-center justify-center shadow-lg shadow-rose-500/30 ring-1 ring-white/20">
              <Music className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  AI Background Music Studio
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold text-[10px] uppercase">
                  YT Music API
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[10px]">
                  Smart Voice Ducking
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate max-w-md sm:max-w-xl">
                Add viral music to &ldquo;{clip.title}&rdquo; — original speech stays 100% crystal clear.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer border border-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Split 2 Columns */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-7">
          {/* Left Column: 9:16 Video Preview Player (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-4">
            <div className="relative aspect-[9/16] w-full max-w-[280px] bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10 ring-1 ring-white/5 flex items-center justify-center group">
              {clip.videoUrl ? (
                <video
                  ref={videoRef}
                  src={clip.videoUrl}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-4 text-center space-y-2">
                  <Headphones className="w-10 h-10 text-rose-400 animate-pulse" />
                  <p className="text-xs font-semibold text-slate-300">Clip Video Source Ready</p>
                  <p className="text-[11px] text-slate-500">Pick a background song on the right to mix and render</p>
                </div>
              )}

              {/* Floating Player Controls Overlay */}
              {clip.videoUrl && (
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between p-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 opacity-90 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      if (!videoRef.current) return;
                      if (isPlaying) {
                        videoRef.current.pause();
                        setIsPlaying(false);
                      } else {
                        videoRef.current.play();
                        setIsPlaying(true);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>

                  <div className="text-[11px] font-mono text-slate-300">
                    {clip.durationSeconds}s Clip
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!videoRef.current) return;
                      videoRef.current.muted = !isMuted;
                      setIsMuted(!isMuted);
                    }}
                    className="p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            {/* Quick Clip Specs */}
            <div className="w-full max-w-[280px] p-3 rounded-xl bg-slate-900/60 border border-white/[0.08] text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span>Duration:</span>
                <span className="font-mono text-white font-bold">{clip.durationSeconds}s ({clip.startTime} - {clip.endTime})</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Moment:</span>
                <span className="text-amber-300 font-semibold">{clip.momentBadge || "Viral Highlight"}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Speech Audio:</span>
                <span className="text-emerald-400 font-semibold">{clip.audioLanguageName || "Original"} (100% Volume)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Music Selector & Controls (7 Cols) */}
          <div className="lg:col-span-7 space-y-5 flex flex-col justify-between">
            <div className="space-y-5">
              {/* Active Selected Song Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/40 via-purple-950/30 to-slate-900 border border-rose-500/30 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc className="w-4 h-4 text-rose-400 animate-spin" style={{ animationDuration: '4s' }} />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Selected Background Music
                    </span>
                  </div>
                  {selectedSong ? (
                    <button
                      type="button"
                      onClick={() => setSelectedSong(null)}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove (Voice Only)</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic">None selected (Original speech only)</span>
                  )}
                </div>

                {selectedSong ? (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-rose-500/40 flex items-center justify-between gap-3">
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-bold text-rose-200 truncate">{selectedSong.title}</p>
                      <p className="text-xs text-rose-300/70 truncate">{selectedSong.artist} {selectedSong.duration ? `• ${selectedSong.duration}` : ""}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-mono text-[11px] font-bold border border-rose-500/40 shrink-0">
                      ACTIVE BGM
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Select one of the curated trending styles below or search any custom song to blend into this clip.
                  </p>
                )}

                {/* Volume Slider with Auto-Ducking Info */}
                {selectedSong && (
                  <div className="pt-2 border-t border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-rose-400" />
                        <span>BGM Volume (Auto-Ducked with Speech):</span>
                      </span>
                      <span className="font-mono text-rose-400 font-extrabold text-sm">
                        {Math.round(bgmVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="0.50"
                      step="0.01"
                      value={bgmVolume}
                      onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
                      className="w-full accent-rose-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>Subtle (10%)</span>
                      <span className="text-rose-400 font-medium">Recommended (20-25%)</span>
                      <span>Loud (50%)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Curated Viral Audio Presets */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Curated Viral BGM Presets</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CURATED_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setSearchQuery(preset.query);
                        handleSearch(preset.query);
                      }}
                      className="p-2.5 rounded-xl text-left bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] hover:border-rose-500/40 transition-all cursor-pointer group"
                    >
                      <p className="text-xs font-bold text-slate-200 group-hover:text-rose-300 truncate">{preset.label}</p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{preset.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* YouTube Music Search Bar */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Search YouTube Music Library</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Search any song, artist, anime OST, phonk, or pop..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSearch(searchQuery);
                        }
                      }}
                      className="w-full pl-3.5 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSearch(searchQuery)}
                    disabled={isSearching || !searchQuery.trim()}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-40"
                  >
                    {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    <span>Search</span>
                  </button>
                </div>
              </div>

              {/* Search Results List */}
              {searchResults.length > 0 && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {searchResults.map((song) => {
                    const isSelected = selectedSong?.videoId === song.videoId;
                    return (
                      <div
                        key={song.videoId}
                        onClick={() => setSelectedSong(song)}
                        className={`p-2.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all border ${
                          isSelected
                            ? "bg-rose-500/20 border-rose-500/50 text-rose-200 shadow-md"
                            : "bg-slate-900/60 hover:bg-slate-800/80 border-white/[0.06] text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected ? "bg-rose-500 text-white" : "bg-slate-800 text-slate-400"
                          }`}>
                            <Music className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{song.title}</p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {song.artist} {song.duration ? `• ${song.duration}` : ""}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition-all ${
                            isSelected
                              ? "bg-rose-500 text-white shadow-md shadow-rose-500/30"
                              : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                          }`}
                        >
                          {isSelected ? "Selected ✓" : "Choose"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Actions & Render Progress */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              {renderError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {renderError}
                </div>
              )}

              {isRendering ? (
                <div className="space-y-2 p-3.5 rounded-2xl bg-slate-900 border border-rose-500/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-rose-300 font-semibold flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-rose-400" />
                      <span>{renderStage || "Mixing Audio & Slicing..."}</span>
                    </span>
                    <span className="font-mono text-rose-400 font-bold">{renderProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 via-pink-500 to-purple-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(5, renderProgress)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-3.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-all cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyMusicAndRender}
                    className="flex-1 py-3.5 px-5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 hover:opacity-95 text-white font-extrabold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>
                      {selectedSong
                        ? `💾 Mix "${selectedSong.title.substring(0, 24)}..." & Render Clip`
                        : "💾 Re-Cut & Render Clip (Voice Only)"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
