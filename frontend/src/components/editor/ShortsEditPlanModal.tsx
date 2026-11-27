"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Copy,
  Check,
  Sparkles,
  Film,
  Music,
  Volume2,
  ZoomIn,
  Subtitles,
  MessageSquare,
  Zap,
  Download,
  Clock,
  Layers,
} from "lucide-react";
import {
  generateViralShortsEditPlan,
  formatEditPlanAsText,
  ShortsEditPlanClipInput,
} from "@/lib/shortsEditPlan";

interface ShortsEditPlanModalProps {
  clip: ShortsEditPlanClipInput | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ShortsEditPlanModal({ clip, isOpen, onClose }: ShortsEditPlanModalProps) {
  const [copied, setCopied] = useState(false);

  const plan = useMemo(() => {
    if (!clip) return null;
    return generateViralShortsEditPlan(clip);
  }, [clip]);

  if (!isOpen || !clip || !plan) return null;

  const handleCopyAll = () => {
    const text = formatEditPlanAsText(clip.title, plan);
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadTxt = () => {
    const text = formatEditPlanAsText(clip.title, plan);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 35)}_Shorts_Edit_Plan.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#090b14] border border-white/10 rounded-3xl shadow-2xl shadow-indigo-950/40 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-white/[0.08] flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  Viral YouTube Shorts Editing Plan
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase">
                  9:16 • 1080x1920 • Hinglish
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">{clip.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAll}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied!" : "Copy Plan"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Download Editing Plan as .txt"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">.TXT</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {/* Quick Specs Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Format & Resolution</span>
              <span className="font-bold text-white">9:16 • 1080x1920</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Target Duration</span>
              <span className="font-bold text-emerald-400">{plan.recommendedDuration}</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Language</span>
              <span className="font-bold text-amber-300">Hinglish (India)</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Source Window</span>
              <span className="font-mono font-bold text-indigo-300">{clip.startTime} - {clip.endTime}</span>
            </div>
          </div>

          {/* 1 & 2: Hook + Opening Caption */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-1.5">
              <h3 className="font-extrabold text-indigo-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>1. Powerful Hook (First 1–2 Seconds)</span>
              </h3>
              <p className="text-slate-200 leading-relaxed font-medium">{plan.powerfulHook}</p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
              <h3 className="font-extrabold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>2. Strong Opening Caption</span>
              </h3>
              <p className="text-white font-black text-sm tracking-wide">{plan.openingCaption}</p>
            </div>
          </div>

          {/* Original Commentary / Value Add */}
          <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-1.5">
            <h3 className="font-extrabold text-emerald-300 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>Original Commentary & Analysis (Retains Context + Adds Value)</span>
            </h3>
            <p className="text-slate-200 leading-relaxed">{plan.originalCommentary}</p>
          </div>

          {/* 3 & 4: Fast-Paced Cuts & Zoom Moments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>3. Fast-Paced Editing Suggestions</span>
              </h3>
              <ul className="space-y-1.5 text-slate-300">
                {plan.fastPacedSuggestions.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <ZoomIn className="w-4 h-4 text-purple-400" />
                <span>4. Zoom-In & Zoom-Out Moments</span>
              </h3>
              <div className="space-y-2">
                {plan.zoomMoments.map((z, idx) => (
                  <div key={idx} className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-300">{z.action}</span>
                      <span className="font-mono text-[10px] text-amber-300">{z.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{z.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5 & 6: Animated Subtitles & Background Music */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <Subtitles className="w-4 h-4 text-amber-400" />
                <span>5. Animated Subtitles</span>
              </h3>
              <p className="text-slate-300"><strong className="text-white">Style:</strong> {plan.animatedSubtitlesPlan.style}</p>
              <p className="text-slate-300"><strong className="text-white">Colors:</strong> {plan.animatedSubtitlesPlan.colors}</p>
              <p className="text-slate-300"><strong className="text-white">Safe Zone:</strong> {plan.animatedSubtitlesPlan.placement}</p>
              <p className="text-amber-300/90 text-[11px]">💡 {plan.animatedSubtitlesPlan.hinglishTip}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <Music className="w-4 h-4 text-rose-400" />
                <span>6. Suitable Background Music</span>
              </h3>
              <p className="text-slate-300"><strong className="text-white">Vibe:</strong> {plan.bgmSuggestions.vibe} ({plan.bgmSuggestions.bpm})</p>
              <p className="text-emerald-300 font-mono text-[11px]">{plan.bgmSuggestions.volumeDucking}</p>
              <ul className="space-y-1 text-slate-300 pt-1">
                {plan.bgmSuggestions.tracks.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 7 & 8: Sound Effects & Smooth Transitions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <span>7. Sound Effects (SFX)</span>
              </h3>
              <div className="space-y-1.5">
                {plan.soundEffects.map((s, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-950/70 border border-slate-800/70">
                    <div>
                      <span className="font-bold text-cyan-300 block">{s.sfx}</span>
                      <span className="text-[11px] text-slate-400">{s.purpose}</span>
                    </div>
                    <span className="font-mono text-[10px] text-amber-300 shrink-0">{s.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="font-extrabold text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>8. Smooth Transitions</span>
              </h3>
              <ul className="space-y-2 text-slate-300">
                {plan.smoothTransitions.map((t, idx) => (
                  <li key={idx} className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/70 leading-relaxed">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 9 & 10: Satisfying Ending & Comment-Generating Question */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-1.5">
              <h3 className="font-extrabold text-purple-300">9. Satisfying Ending</h3>
              <p className="text-slate-200 leading-relaxed">{plan.satisfyingEnding}</p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 space-y-1.5">
              <h3 className="font-extrabold text-rose-300">10. Comment-Generating Question</h3>
              <p className="text-white font-semibold leading-relaxed">{plan.commentQuestion}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
