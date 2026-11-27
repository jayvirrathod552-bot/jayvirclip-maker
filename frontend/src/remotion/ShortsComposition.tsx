import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from "remotion";

export interface CaptionWord {
  word: string;
  start: number; // in seconds
  end: number;   // in seconds
}

export interface ShortsCompositionProps {
  videoUrl?: string;
  youtubeId?: string;
  thumbnailUrl?: string;
  startSeconds?: number;
  title?: string;
  hookText?: string;
  viralScore?: number;
  fitMode?: "smart_fit" | "portrait_fill";
  captions?: CaptionWord[];
  cropMode?: "center" | "face_track" | "fill";
  showOverlays?: boolean;
}

export const ShortsComposition: React.FC<ShortsCompositionProps> = ({
  videoUrl,
  youtubeId,
  thumbnailUrl,
  startSeconds = 0,
  title = "Viral AI Short",
  hookText = "Top Viral Hook",
  viralScore = 95,
  fitMode = "smart_fit", // Default is Smart Fit (Zero Cut - full video visible)
  captions = [],
  showOverlays = false, // Clean by default!
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentTime = frame / fps;

  // Active spoken word
  const activeWordIndex = captions.findIndex(
    (cap) => currentTime >= cap.start && currentTime <= cap.end
  );

  const currentChunkStart = Math.max(0, activeWordIndex - 2);
  const currentChunk = captions.slice(currentChunkStart, currentChunkStart + 5);

  const badgeSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 100 },
  });

  const progress = (frame / durationInFrames) * 100;

  return (
    <AbsoluteFill className="bg-[#05060a] text-white font-sans overflow-hidden select-none">
      {/* 9:16 Vertical Stage */}
      <AbsoluteFill className="items-center justify-center overflow-hidden">
        {fitMode === "smart_fit" ? (
          /* Smart Fit Mode: 100% of widescreen video is preserved, zero cut off */
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            {/* Ambient Blurred Background Glow */}
            {thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover scale-135 blur-[32px] opacity-40 pointer-events-none"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/70 via-slate-900 to-black" />
            )}

            {/* Dark vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/80 pointer-events-none" />

            {/* Center: Perfectly fitted 16:9 Video Frame (Nothing cut off) */}
            <div className="relative w-full aspect-video z-10 shadow-2xl overflow-hidden rounded-2xl border-2 border-indigo-500/25 bg-black">
              {youtubeId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&start=${Math.floor(startSeconds)}&loop=1&playlist=${youtubeId}&modestbranding=1&rel=0`}
                  className="w-full h-full object-cover pointer-events-none"
                  style={{ filter: "contrast(1.05) saturate(1.1)" }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                />
              ) : videoUrl ? (
                <video
                  src={videoUrl}
                  className="w-full h-full object-contain"
                  muted
                />
              ) : thumbnailUrl ? (
                <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover" />
              ) : null}
            </div>
          </div>
        ) : (
          /* Portrait Fill Zoom Mode */
          <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-black">
            {youtubeId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&start=${Math.floor(startSeconds)}&loop=1&playlist=${youtubeId}&modestbranding=1&rel=0`}
                className="absolute w-[360%] h-[120%] max-w-none pointer-events-none scale-105 object-cover"
                style={{ filter: "contrast(1.08) saturate(1.15)" }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            ) : videoUrl ? (
              <video
                src={videoUrl}
                className="w-full h-full object-cover scale-110"
                style={{ filter: "contrast(1.05) saturate(1.1)" }}
                muted
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-transparent to-black/85 pointer-events-none" />
          </div>
        )}
      </AbsoluteFill>

      {/* Overlays: ONLY when showOverlays is true */}
      {showOverlays && (
        <>
          {/* Top Header: Viral Hook Score */}
          <div 
            className="absolute top-14 left-0 right-0 px-8 flex items-center justify-end z-30"
            style={{ transform: `scale(${badgeSpring})` }}
          >
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-amber-500/25 border border-amber-500/40 text-amber-300 backdrop-blur-xl shadow-lg">
              <span className="text-sm">🔥</span>
              <span className="text-xs font-bold">{viralScore}/100</span>
              <span className="text-[10px] uppercase font-semibold text-amber-200/80">Viral Score</span>
            </div>
          </div>

          {/* Upper Title / Hook Banner */}
          {hookText && (
            <div className="absolute top-26 left-6 right-6 z-20 text-center">
              <div className="inline-block px-5 py-2.5 rounded-2xl bg-indigo-950/90 border border-indigo-500/40 backdrop-blur-lg shadow-xl max-w-full">
                <h2 className="text-sm font-bold tracking-tight text-white uppercase drop-shadow-md line-clamp-2">
                  {hookText}
                </h2>
              </div>
            </div>
          )}

          {/* Animated Dynamic Karaoke Captions */}
          <div className="absolute bottom-28 left-6 right-6 z-30 text-center flex flex-wrap items-center justify-center gap-2 px-4">
            {currentChunk.length > 0 ? (
              currentChunk.map((cap, i) => {
                const isActive = currentTime >= cap.start && currentTime <= cap.end;
                return (
                  <span
                    key={i}
                    className={`transition-all duration-150 inline-block px-2.5 py-1 rounded-xl text-2xl font-black uppercase tracking-wide drop-shadow-2xl ${
                      isActive
                        ? "bg-amber-400 text-black scale-115 rotate-[-1deg] shadow-lg shadow-amber-400/50 font-extrabold"
                        : "text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                    }`}
                  >
                    {cap.word}
                  </span>
                );
              })
            ) : (
              <div className="space-y-1">
                <span className="text-xl font-black text-amber-400 drop-shadow-md uppercase tracking-wide">
                  {title || "Viral AI Highlight"}
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Bottom Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-slate-900/60 z-30">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>
    </AbsoluteFill>
  );
};
