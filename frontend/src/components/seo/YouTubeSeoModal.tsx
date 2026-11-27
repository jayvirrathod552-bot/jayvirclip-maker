"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Copy,
  Check,
  TrendingUp,
  Hash,
  Search,
  MessageSquare,
  Megaphone,
  FileText,
  Download,
  Sparkles,
} from "lucide-react";
import {
  generateYouTubeSeoPack,
  formatSeoPackAsText,
  SeoClipInput,
} from "@/lib/youtubeSeoPack";

interface YouTubeSeoModalProps {
  clip: SeoClipInput | null;
  isOpen: boolean;
  onClose: () => void;
}

export function YouTubeSeoModal({ clip, isOpen, onClose }: YouTubeSeoModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const pack = useMemo(() => {
    if (!clip) return null;
    return generateYouTubeSeoPack(clip);
  }, [clip]);

  if (!isOpen || !clip || !pack) return null;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownloadTxt = () => {
    const content = formatSeoPackAsText(clip.title, pack);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 35)}_YouTube_SEO.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#090b14] border border-white/10 rounded-3xl shadow-2xl shadow-emerald-950/30 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-white/[0.08] flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  YouTube Shorts SEO Expert Pack
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[10px] font-black uppercase">
                  English + Hinglish • High CTR
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">{clip.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyText("all", formatSeoPackAsText(clip.title, pack))}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              {copiedKey === "all" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === "all" ? "Copied All!" : "Copy Full SEO"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Download SEO Pack as .txt"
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
          {/* 1. 10 Viral Titles */}
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <h3 className="font-extrabold text-amber-300 flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>1. 10 Catchy Viral-Style Titles (Curiosity-Driven, Non-Misleading)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {pack.titles.map((title, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex items-center justify-between gap-2"
                >
                  <span className="text-slate-200 font-medium">
                    <strong className="text-amber-400 font-mono mr-1.5">{idx + 1}.</strong>
                    {title}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`t_${idx}`, title)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0 cursor-pointer"
                    title="Copy this title"
                  >
                    {copiedKey === `t_${idx}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 2. 3 Engaging Descriptions */}
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <h3 className="font-extrabold text-indigo-300 flex items-center gap-1.5 text-sm">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>2. 3 Engaging Descriptions</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {pack.descriptions.map((desc, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-2.5"
                >
                  <p className="text-slate-300 whitespace-pre-line leading-relaxed">{desc}</p>
                  <button
                    type="button"
                    onClick={() => copyText(`d_${idx}`, desc)}
                    className="w-full py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === `d_${idx}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === `d_${idx}` ? "Copied!" : `Copy Desc ${idx + 1}`}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3 & 4: 15 Hashtags & SEO Keywords */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-cyan-300 flex items-center gap-1.5">
                  <Hash className="w-4 h-4 text-cyan-400" />
                  <span>3. 15 Relevant Hashtags</span>
                </h3>
                <button
                  type="button"
                  onClick={() => copyText("tags", pack.hashtags.join(" "))}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-[11px] cursor-pointer"
                >
                  {copiedKey === "tags" ? "Copied ✓" : "Copy All 15"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pack.hashtags.map((h) => (
                  <span
                    key={h}
                    className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-200 font-mono text-[11px]"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <span>4. SEO Keywords (YouTube Tags)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => copyText("kw", pack.seoKeywords.join(", "))}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-[11px] cursor-pointer"
                >
                  {copiedKey === "kw" ? "Copied ✓" : "Copy Tags"}
                </button>
              </div>
              <p className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[11px] leading-relaxed">
                {pack.seoKeywords.join(", ")}
              </p>
            </div>
          </div>

          {/* 5 & 6: Pinned Comment & Strong Call to Action */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-purple-300 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                  <span>5. Pinned Comment (Engagement)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => copyText("pin", pack.pinnedComment)}
                  className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 font-bold text-[11px] cursor-pointer"
                >
                  {copiedKey === "pin" ? "Copied ✓" : "Copy"}
                </button>
              </div>
              <p className="text-white leading-relaxed font-medium">{pack.pinnedComment}</p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-rose-300 flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-rose-400" />
                  <span>6. Strong Call To Action (CTA)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => copyText("cta", pack.callToAction)}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-[11px] cursor-pointer"
                >
                  {copiedKey === "cta" ? "Copied ✓" : "Copy"}
                </button>
              </div>
              <p className="text-white leading-relaxed font-medium">{pack.callToAction}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
