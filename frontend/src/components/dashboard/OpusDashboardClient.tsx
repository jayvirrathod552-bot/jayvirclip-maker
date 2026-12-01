"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Video, 
  UploadCloud, 
  Sparkles, 
  Coins, 
  Zap, 
  Play, 
  Pause,
  Download, 
  Share2, 
  Link as LinkIcon, 
  Film, 
  CheckCircle2, 
  Loader2, 
  Clock, 
  Flame, 
  AlertCircle,
  Plus,
  Maximize2,
  Crop,
  Search,
  Database,
  Trash2,
  Globe,
  Languages,
  Check,
  Scissors,
  Edit3,
  Folder,
  FolderOpen,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { RemotionClipPlayer } from "@/components/video/RemotionClipPlayer";
import { PricingModal } from "@/components/billing/PricingModal";
import { ShortsEditPlanModal } from "@/components/editor/ShortsEditPlanModal";
import { YouTubeSeoModal } from "@/components/seo/YouTubeSeoModal";
import { DownloadOptionsModal } from "@/components/video/DownloadOptionsModal";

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
  sourceVideoUrl?: string;
  folderName?: string;
  videoTitle?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  captions?: { word: string; start: number; end: number }[];
  momentBadge?: string;
  momentType?: "reveal" | "action" | "pricing" | "warning" | "hack" | "climax" | "general";
  momentColor?: string;
  hookQuote?: string;
  climaxQuote?: string;
  speechSpeed?: number;
}

interface OpusDashboardClientProps {
  initialCredits?: number;
  userEmail?: string;
  userName?: string;
}

export function OpusDashboardClient({
  initialCredits = 9999,
  userEmail = "creator@opusclone.local",
  userName = "Creator Studio",
}: OpusDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<"file" | "url">("url");
  const [videoUrl, setVideoUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // Customization controls
  const [clipCount, setClipCount] = useState<number | "all">("all");
  const [customClipCountInput, setCustomClipCountInput] = useState<string>("");
  const [fitMode, setFitMode] = useState<"smart_fit" | "portrait_fill">("smart_fit"); // Default: Zero Cut!
  const [quality, setQuality] = useState<"720p" | "1080p" | "4k">("1080p");
  const [clipMode, setClipMode] = useState<"auto" | "manual">("auto");
  const [manualStartTime, setManualStartTime] = useState("");
  const [manualEndTime, setManualEndTime] = useState("");
  const [durationPreference, setDurationPreference] = useState<"auto" | "30_60" | "60_120" | "120_180" | "custom">("auto");
  const [customDuration, setCustomDuration] = useState<string>("60");
  const [modalTab, setModalTab] = useState<"watch" | "edit">("watch");

  // Batch cutting all clips state (One-click render all with overall % progress)
  const [isBatchCutting, setIsBatchCutting] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchStage, setBatchStage] = useState("");
  const [batchCompleted, setBatchCompleted] = useState(0);
  const [batchTotal, setBatchTotal] = useState(0);
  
  // Interactive Folders state (Open / Collapsed manual folders)
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  const toggleFolder = (folderKey: string) => {
    setOpenFolders((prev) => ({
      ...prev,
      [folderKey]: !prev[folderKey],
    }));
  };

  const setAllFoldersOpen = (keys: string[], isOpen: boolean) => {
    const next: Record<string, boolean> = {};
    keys.forEach((k) => (next[k] = isOpen));
    setOpenFolders(next);
  };

  // Pause / Resume & ETA tracking for folder batch rendering
  const [pausedFolders, setPausedFolders] = useState<Record<string, boolean>>({});
  const pausedFoldersRef = useRef<Record<string, boolean>>({});
  const [activeBatchFolderKey, setActiveBatchFolderKey] = useState<string | null>(null);
  const [batchEtaText, setBatchEtaText] = useState<string>("");
  const batchStartTimeRef = useRef<number>(Date.now());

  const formatEta = (seconds: number): string => {
    const s = Math.max(1, Math.round(seconds));
    if (s < 60) return `~${s}s left`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `~${m}m ${rem}s left`;
  };
  
  // Pre-analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<{
    title: string;
    durationFormatted: string;
    suggestedCount: number;
    maxPossibleClips?: number;
    maxPossibleClips30s?: number;
    maxPossibleClips180s?: number;
    reasoning: string;
    thumbnailUrl: string;
  } | null>(null);

  // Pipeline status state
  const [isProcessing, setIsProcessing] = useState(false);
  const [pipelineStage, setPipelineStage] = useState(0); // 0 to 4
  const [pipelineProgress, setPipelineProgress] = useState(0);

  // Multi-Language Dubbed Tracks State
  interface AudioTrackOption {
    code: string;
    rawCode?: string;
    name: string;
    flag: string;
  }
  const [detectedAudioTracks, setDetectedAudioTracks] = useState<AudioTrackOption[]>([]);
  const [selectedAudioLang, setSelectedAudioLang] = useState<string>("hi");
  const [selectedAudioLangName, setSelectedAudioLangName] = useState<string>("Hindi (हिन्दी Auto Default)");
  const [isDetectingAudio, setIsDetectingAudio] = useState(false);

  // Clips gallery state
  const [clips, setClips] = useState<ClipItem[]>([
    {
      id: "initial_demo_1",
      title: "🔥 The Fatal Mistake 99% Of Founders Make!",
      hook: "Most founders fail because of this one fatal mistake",
      viralScore: 98,
      hookScore: 99,
      flowScore: 97,
      trendScore: 98,
      explanation: "Immediate emotional contrast hook in 0-2s locks viewer attention. Zero mid-sentence drops.",
      socialCaption: "Wait till the end! ⚡ What's your biggest business lesson? Drop below 👇 #founders #startups #viral #opusclip",
      hashtags: ["#startups", "#viral", "#shorts", "#reels", "#fyp"],
      startTime: "01:14",
      endTime: "01:44",
      startSeconds: 74,
      endSeconds: 104,
      durationSeconds: 30,
      aspectRatio: "9:16",
      thumbnailUrl: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&auto=format&fit=crop&q=80",
      captions: [
        { word: "Ninety", start: 0.1, end: 0.4 },
        { word: "nine", start: 0.4, end: 0.7 },
        { word: "percent", start: 0.7, end: 1.1 },
        { word: "of", start: 1.1, end: 1.3 },
        { word: "founders", start: 1.3, end: 1.8 },
        { word: "build", start: 1.9, end: 2.2 },
        { word: "products", start: 2.2, end: 2.7 },
        { word: "nobody", start: 2.8, end: 3.2 },
        { word: "actually", start: 3.2, end: 3.6 },
        { word: "wants.", start: 3.6, end: 4.2 },
      ],
    },
    {
      id: "initial_demo_2",
      title: "⚡ Stop Burning $10,000 On Cloud GPU Bills!",
      hook: "You don't need a $10,000 monthly GPU bill anymore",
      viralScore: 95,
      hookScore: 96,
      flowScore: 94,
      trendScore: 95,
      explanation: "Strong financial savings curiosity hook followed by concrete technical benchmark.",
      socialCaption: "Local AI changes everything. 💸 Would you ditch cloud APIs? #ai #localai #coding #tech #shorts",
      hashtags: ["#ai", "#localai", "#tech", "#shorts", "#trending"],
      startTime: "04:32",
      endTime: "05:02",
      startSeconds: 272,
      endSeconds: 302,
      durationSeconds: 30,
      aspectRatio: "9:16",
      thumbnailUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
      captions: [
        { word: "Stop", start: 0.1, end: 0.4 },
        { word: "burning", start: 0.4, end: 0.8 },
        { word: "money", start: 0.8, end: 1.2 },
        { word: "on", start: 1.2, end: 1.4 },
        { word: "cloud", start: 1.4, end: 1.8 },
        { word: "tokens.", start: 1.8, end: 2.3 },
        { word: "Local", start: 2.4, end: 2.8 },
        { word: "models", start: 2.8, end: 3.2 },
        { word: "are", start: 3.2, end: 3.4 },
        { word: "ten", start: 3.4, end: 3.7 },
        { word: "times", start: 3.7, end: 4.0 },
        { word: "faster.", start: 4.0, end: 4.6 },
      ],
    },
  ]);

  // Modal states
  const [activePreviewClip, setActivePreviewClip] = useState<ClipItem | null>(null);
  const [activeEditPlanClip, setActiveEditPlanClip] = useState<ClipItem | null>(null);
  const [activeSeoClip, setActiveSeoClip] = useState<ClipItem | null>(null);
  const [activeDownloadClip, setActiveDownloadClip] = useState<ClipItem | null>(null);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [cuttingClipId, setCuttingClipId] = useState<string | null>(null);
  const [cuttingProgressMap, setCuttingProgressMap] = useState<Record<string, number>>({});
  const [queuedClipIds, setQueuedClipIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modern In-App Toast System
  interface ToastMessage {
    id: string;
    type: "success" | "error" | "info" | "warning";
    title: string;
    description?: string;
  }
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (type: "success" | "error" | "info" | "warning", title: string, description?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Direct 1-click real FFmpeg cut & download handler with live progress streaming
  const handleCutAndDownloadClip = async (clip: ClipItem) => {
    // If video is already cut, trigger instant reliable Blob download
    if (clip.videoUrl) {
      try {
        const res = await fetch(clip.videoUrl);
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_9_16.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000);
      } catch {
        const a = document.createElement("a");
        a.href = clip.videoUrl;
        a.download = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_9_16.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      return;
    }

    setCuttingClipId(clip.id);
    setCuttingProgressMap((prev) => ({ ...prev, [clip.id]: 12 }));

    try {
      const fullUrl = clip.youtubeId 
        ? `https://www.youtube.com/watch?v=${clip.youtubeId}` 
        : (clip.sourceVideoUrl || videoUrl);

      if (!fullUrl) {
        showToast("error", "Source Not Found", "Video source URL or YouTube ID is not available.");
        return;
      }

      const res = await fetch("/api/cut-clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: fullUrl,
          startSeconds: clip.startSeconds || 0,
          endSeconds: clip.endSeconds || (clip.startSeconds || 0) + 30,
          clipId: clip.id,
          fitMode,
          audioLanguage: clip.audioLanguage || selectedAudioLang || "default",
          quality,
          folderName: clip.folderName,
          captions: clip.captions || [],
        }),
      });

      if (!res.body) throw new Error("No response body.");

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
              if (data.pct !== undefined) setCuttingProgressMap((prev) => ({ ...prev, [clip.id]: data.pct }));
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
              setCuttingProgressMap((prev) => ({ ...prev, [clip.id]: data.pct }));
            }
            if (data.clipUrl) {
              finalClipUrl = data.clipUrl;
            }
            if (data.error) {
              showToast("error", "Render Notice", data.error);
            }
          } catch {}
        }
      }

      const defaultPath = clip.folderName ? `/clips/${clip.folderName}/${clip.id}_9_16.mp4` : `/clips/${clip.id}_9_16.mp4`;
      const resolvedUrl = finalClipUrl || defaultPath;
      setClips((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, videoUrl: resolvedUrl } : c))
      );
      // Trigger automatic browser download
      const a = document.createElement("a");
      a.href = resolvedUrl;
      a.download = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_9_16.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("success", "Download Ready!", `Clip "${clip.title.substring(0, 28)}..." rendered and downloaded.`);
    } catch (err: any) {
      showToast("error", "Export Failed", err.message || "Failed to cut video.");
    } finally {
      setCuttingClipId(null);
    }
  };

  // Batch cut ALL pending clips at once via persistent server-side background queue
  const handleBatchCutAllClips = async () => {
    const pending = clips.filter((c) => !c.videoUrl);
    if (pending.length === 0) {
      showToast("info", "All Clips Ready!", "Every clip is already cut and ready to download.");
      return;
    }
    await handleBatchCutFolderClips(pending, "All Folders", pending[0]?.folderName || "all_clips");
  };

  // Pause / Resume & Delete Folder handlers (Server-Side Persistent Queue)
  const handlePauseFolder = async (folderKey: string) => {
    pausedFoldersRef.current[folderKey] = true;
    setPausedFolders((prev) => ({ ...prev, [folderKey]: true }));
    try {
      await fetch("/api/batch-cut", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pause", folderKey }),
      });
    } catch {}
    setBatchStage("⏸️ Paused — Click Resume anytime to continue.");
    showToast("info", "Folder Rendering Paused ⏸️", "Click Resume on the folder whenever you want to continue.");
  };

  const handleDeleteFolder = async (folderKey: string, folderTitle: string) => {
    if (!confirm(`Delete entire folder "${folderTitle}" and all its generated clips from disk & database?`)) {
      return;
    }
    if (activeBatchFolderKey === folderKey) {
      pausedFoldersRef.current[folderKey] = true;
    }
    try {
      const res = await fetch(`/api/database/clips?folder=${encodeURIComponent(folderKey)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setClips((prev) => prev.filter((c) => (c.folderName || c.youtubeId) !== folderKey && c.folderName !== folderKey));
        showToast("success", "Folder Deleted 🗑️", `Removed "${folderTitle}" and ${data.deletedClips || 0} clips.`);
      } else {
        showToast("error", "Delete Failed", data.error || "Could not delete folder.");
      }
    } catch (err: any) {
      showToast("error", "Delete Error", err.message || "Failed to delete folder.");
    }
  };

  // Start / Resume Server-Side Persistent Batch Cut (continues even if user closes browser!)
  const handleBatchCutFolderClips = async (folderClips: ClipItem[], folderTitle: string, folderKeyParam?: string) => {
    if (folderClips.length === 0) return;
    const fKey = folderKeyParam || folderClips[0]?.folderName || folderTitle;
    pausedFoldersRef.current[fKey] = false;
    setPausedFolders((prev) => ({ ...prev, [fKey]: false }));
    setActiveBatchFolderKey(fKey);
    setIsBatchCutting(true);
    setBatchProgress(5);
    const pendingCount = folderClips.filter((c) => !c.videoUrl).length;
    setBatchTotal(folderClips.length);
    setBatchEtaText(pendingCount > 0 ? formatEta(pendingCount * 10) : "Done!");
    setBatchStage(`Background server queue started for: ${folderTitle}...`);

    try {
      await fetch("/api/batch-cut", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: pausedFolders[fKey] ? "resume" : "start",
          folderKey: fKey,
          folderTitle,
          clips: folderClips,
          fitMode,
          quality,
          audioLanguage: selectedAudioLang || "default",
          fallbackVideoUrl: videoUrl,
        }),
      });
    } catch (err) {
      console.error("Failed to enqueue background batch cut:", err);
    }
  };

  // Sync live status & smooth 1-second ETA countdown from Server-Side Batch Queue
  useEffect(() => {
    let active = true;
    const pollQueue = async () => {
      try {
        const res = await fetch("/api/batch-cut", { cache: "no-store" });
        const status = await res.json();
        if (!active || !status.success) return;

        if (status.completedClipUrls && Object.keys(status.completedClipUrls).length > 0) {
          setClips((prev) => {
            let changed = false;
            const next = prev.map((c) => {
              const newUrl = status.completedClipUrls[c.id];
              if (newUrl && c.videoUrl !== newUrl) {
                changed = true;
                return { ...c, videoUrl: newUrl };
              }
              return c;
            });
            return changed ? next : prev;
          });
        }

        if (status.pausedFolders) {
          setPausedFolders((prev) => ({ ...prev, ...status.pausedFolders }));
        }

        if (status.isRunning) {
          setIsBatchCutting(true);
          setActiveBatchFolderKey(status.activeFolderKey || null);
          setBatchProgress(status.overallPct || 5);
          setBatchCompleted(status.completedInBatch || 0);
          setBatchTotal(status.totalInBatch || 0);
          setBatchStage(status.currentClipStage || "Rendering clips in background...");
          setBatchEtaText(status.etaSeconds > 0 ? formatEta(status.etaSeconds) : "Finishing...");
          setQueuedClipIds(Array.isArray(status.queuedClipIds) ? status.queuedClipIds : []);
          if (status.activeClipId) {
            setCuttingProgressMap((prev) => ({ ...prev, [status.activeClipId]: status.currentClipPct || 15 }));
          }
        } else {
          setQueuedClipIds([]);
          setIsBatchCutting((wasRunning) => {
            if (wasRunning) {
              setBatchProgress(100);
              setBatchEtaText("Complete!");
              setActiveBatchFolderKey(null);
            }
            return false;
          });
        }
      } catch {}
    };

    pollQueue();
    const interval = setInterval(pollQueue, 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const [dbLoading, setDbLoading] = useState(false);

  // Load previously generated & stored clips from database on page load
  useEffect(() => {
    async function loadDatabaseClips() {
      try {
        setDbLoading(true);
        const res = await fetch("/api/database/clips");
        const data = await res.json();
        if (data.success && Array.isArray(data.clips) && data.clips.length > 0) {
          const seen = new Set<string>();
          const unique = data.clips.filter((c: ClipItem) => {
            const key = `${c.youtubeId || c.videoTitle || c.folderName || 'vid'}_${c.startSeconds}_${c.endSeconds}`;
            if (seen.has(key) || seen.has(c.id)) return false;
            seen.add(key);
            seen.add(c.id);
            return true;
          });
          setClips(unique);
        }
      } catch (err) {
        console.error("Error loading clips from database:", err);
      } finally {
        setDbLoading(false);
      }
    }
    loadDatabaseClips();
  }, []);

  const handleDeleteClip = async (clipId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Remove this clip from database?")) return;
    try {
      await fetch(`/api/database/clips?id=${encodeURIComponent(clipId)}`, {
        method: "DELETE",
      });
      setClips((prev) => prev.filter((c) => c.id !== clipId));
    } catch (err) {
      console.error(err);
    }
  };

  const stages = [
    { title: "Audio & Transcript Analysis", desc: "Inspecting full speech timeline & sentence boundaries" },
    { title: "Virality Scoring & Timestamp Selection", desc: "Calculating curiosity triggers & emotional peaks" },
    { title: "Smart 9:16 Framing (Zero Cut)", desc: "Fitting full widescreen view with ambient blurred background" },
    { title: "Synced Dynamic Karaoke Subtitles", desc: "Generating word-by-word timed animations (100% No Watermark)" },
  ];

  const detectAudioTracks = async (url: string) => {
    if (!url.trim()) return;
    setIsDetectingAudio(true);
    try {
      const res = await fetch("/api/detect-audio-tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: url.trim() }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.tracks) && data.tracks.length > 0) {
        setDetectedAudioTracks(data.tracks);
        // Default to Hindi dub if present, else keep Hindi auto-fallback or first available
        const hi = data.tracks.find((t: AudioTrackOption) => t.code === "hi");
        if (hi) {
          setSelectedAudioLang("hi");
          setSelectedAudioLangName(hi.name);
        } else {
          setSelectedAudioLang("hi");
          setSelectedAudioLangName("Hindi (Auto / Original Fallback)");
        }
      } else {
        setDetectedAudioTracks([]);
        setSelectedAudioLang("hi");
        setSelectedAudioLangName("Hindi (हिन्दी Auto Default)");
      }
    } catch {
      setDetectedAudioTracks([]);
      setSelectedAudioLang("hi");
      setSelectedAudioLangName("Hindi (हिन्दी Auto Default)");
    } finally {
      setIsDetectingAudio(false);
    }
  };

  // Pre-analyze link to recommend clip count & check dubbed audio tracks
  const handleAnalyzeVideo = async (targetUrl?: string) => {
    const url = (targetUrl || videoUrl).trim();
    if (!url) return;

    // Fire audio dub detection in parallel
    detectAudioTracks(url);

    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/analyze-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: url }),
      });
      const data = await res.json();
      if (data.success) {
        setAnalysisReport({
          title: data.title,
          durationFormatted: data.durationFormatted,
          suggestedCount: data.suggestedCount,
          maxPossibleClips: data.maxPossibleClips,
          maxPossibleClips30s: data.maxPossibleClips30s,
          maxPossibleClips180s: data.maxPossibleClips180s,
          reasoning: data.reasoning,
          thumbnailUrl: data.thumbnailUrl,
        });
        if (clipCount !== "all") {
          setClipCount(data.suggestedCount);
        }
      }
    } catch (err: any) {
      console.warn("Analysis notice:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Auto-analyze debounced when user types or enters valid link
  useEffect(() => {
    const trimmed = videoUrl.trim();
    if (!trimmed || isAnalyzing) return;
    if (trimmed.includes("youtu") || trimmed.length === 11) {
      const timer = setTimeout(() => {
        handleAnalyzeVideo(trimmed);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [videoUrl]);

  const handleStartProcessing = async () => {
    if (!selectedFile && !videoUrl.trim()) {
      showToast("warning", "Input Required", "Please paste a YouTube URL or upload a video file.");
      return;
    }

    setIsProcessing(true);
    setPipelineStage(0);
    setPipelineProgress(15);

    const stageTimer1 = setTimeout(() => { setPipelineStage(1); setPipelineProgress(40); }, 900);
    const stageTimer2 = setTimeout(() => { setPipelineStage(2); setPipelineProgress(70); }, 1800);
    const stageTimer3 = setTimeout(() => { setPipelineStage(3); setPipelineProgress(90); }, 2700);

    try {
      const formData = new FormData();
      if (selectedFile) formData.append("file", selectedFile);
      if (videoUrl.trim()) formData.append("videoUrl", videoUrl.trim());
      formData.append("clipCount", clipCount.toString());
      formData.append("removeWatermark", "true");
      formData.append("fitMode", fitMode);
      formData.append("audioLanguage", selectedAudioLang);
      formData.append("audioLanguageName", selectedAudioLangName);
      formData.append("quality", quality);
      formData.append("durationPreference", durationPreference);
      formData.append("customDuration", customDuration);

      // Pass manual timestamps if user entered manual time mode
      if (clipMode === "manual" && manualStartTime.trim() && manualEndTime.trim()) {
        formData.append("manualStartTime", manualStartTime.trim());
        formData.append("manualEndTime", manualEndTime.trim());
      }

      const res = await fetch("/api/process-video", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      clearTimeout(stageTimer3);

      if (data.success && data.clips && data.clips.length > 0) {
        setPipelineStage(3);
        setPipelineProgress(100);

        setClips((prev) => {
          const combined = [...data.clips, ...prev];
          const seen = new Set<string>();
          return combined.filter((c: ClipItem) => {
            const key = `${c.youtubeId || c.videoTitle || c.folderName || 'vid'}_${c.startSeconds}_${c.endSeconds}`;
            if (seen.has(key) || seen.has(c.id)) return false;
            seen.add(key);
            seen.add(c.id);
            return true;
          });
        });

        if (data.folderName) {
          setOpenFolders((prev) => ({ ...prev, [data.folderName]: true }));
        }
        setIsProcessing(false);
        setSelectedFile(null);

        // Auto-render all generated clips in the background so they are ready immediately!
        if (data.clips && data.clips.length > 0) {
          handleBatchCutFolderClips(data.clips, data.videoTitle || data.folderName || "Video Clips", data.folderName);
        }
      } else {
        showToast("error", "Processing Failed", data.error || "Could not process video. Please verify the URL.");
        setIsProcessing(false);
      }
    } catch (err: any) {
      console.error(err);
      showToast("error", "Processing Error", err.message || "Failed to process video.");
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Ambient Cosmic Studio Glow Background Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-15%] left-[20%] w-[650px] h-[650px] bg-indigo-600/12 rounded-full blur-[150px]" />
        <div className="absolute top-[25%] right-[5%] w-[550px] h-[550px] bg-purple-600/10 rounded-full blur-[160px]" />
        <div className="absolute bottom-[-10%] left-[30%] w-[600px] h-[600px] bg-emerald-600/8 rounded-full blur-[170px]" />
      </div>

      {/* Top Navbar */}
      <header className="border-b border-white/[0.08] bg-[#070913]/85 backdrop-blur-xl sticky top-0 z-40 shadow-2xl shadow-black/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-indigo-600/30 ring-1 ring-white/20">
              <Video className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-white tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text">
                  Jayvir Studio
                </span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Engine 3.0</span>
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                AI Best Moments &amp; 9:16 Clipper • Powered by <span className="text-amber-300 font-bold tracking-wide">JAYVIR RATHOD</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Database Stored Badge */}
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 border border-indigo-500/30 text-indigo-300 text-xs font-semibold shadow-sm backdrop-blur-md"
              title="Persistent Local Database Active"
            >
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span>DB: <strong className="text-white font-mono">{clips.length}</strong></span>
            </div>

            {/* Unlimited Credits Badge */}
            <div
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-emerald-500/30 shadow-sm backdrop-blur-md"
              title="Unlimited free video processing active"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs text-slate-400">Credits:</span>
              <span className="text-xs font-bold text-emerald-400">∞ Free</span>
            </div>

            {/* Zero Watermark Pill */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold backdrop-blur-md">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>No Watermark</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 relative z-10">
        {/* Upload & Generator Section */}
        <section className="bg-gradient-to-b from-slate-900/70 to-slate-950/80 border border-white/[0.09] rounded-3xl p-6 sm:p-9 backdrop-blur-xl relative overflow-hidden shadow-2xl">
          <div className="max-w-2xl mx-auto space-y-7">
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-violet-500/10 via-indigo-500/15 to-pink-500/10 border border-indigo-500/30 text-[11px] font-semibold text-indigo-300 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                <span>Senior Video Editor AI • Peak Moment Detection</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                Turn Any Video Into Viral Shorts <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
                  Like a World-Class Editor
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
                AI scans full speech timeline • Extracts thrilling climaxes & revelations • Smart 9:16 Zero Cut • Synced Subtitles
              </p>
            </div>

            {/* Tab switch: URL vs File Upload */}
            <div className="flex items-center justify-center p-1 rounded-xl bg-slate-950/80 border border-slate-800 max-w-xs mx-auto">
              <button
                onClick={() => setActiveTab("url")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all ${
                  activeTab === "url"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                YouTube / URL
              </button>
              <button
                onClick={() => setActiveTab("file")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all ${
                  activeTab === "file"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Upload File
              </button>
            </div>

            {/* Tab 1: YouTube / Podcast URL Input */}
            {activeTab === "url" && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <LinkIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleStartProcessing();
                        }
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData("text");
                        if (pasted && pasted.trim()) {
                          setVideoUrl(pasted.trim());
                          handleAnalyzeVideo(pasted.trim());
                        }
                      }}
                      placeholder="Paste YouTube link & Press Enter (e.g. https://www.youtube.com/watch?v=...)"
                      className="w-full pl-10 pr-4 py-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono"
                    />
                  </div>

                  {/* 1-Click Fast Generate Button */}
                  <button
                    type="button"
                    onClick={handleStartProcessing}
                    disabled={isProcessing || !videoUrl.trim()}
                    className="py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white font-extrabold text-xs shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Generate viral clips directly from this link"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>⚡ Generate Clips</span>
                      </>
                    )}
                  </button>

                  {/* Scan Info Button */}
                  <button
                    type="button"
                    onClick={() => handleAnalyzeVideo()}
                    disabled={isAnalyzing || !videoUrl.trim()}
                    className="py-3.5 px-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer disabled:opacity-40"
                    title="Quickly inspect video duration, stats & clip prediction"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    ) : (
                      <Search className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                    <span>{isAnalyzing ? "Scanning..." : "Scan Info"}</span>
                  </button>
                </div>

                {/* Live Scanning Visual Feedback */}
                {isAnalyzing && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-purple-950/70 border border-indigo-500/50 flex items-center justify-between gap-3 animate-pulse shadow-lg shadow-indigo-600/10">
                    <div className="flex items-center gap-2.5">
                      <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                      <div>
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>AI Video Intelligence Analyzing...</span>
                        </p>
                        <p className="text-[11px] text-indigo-300">Scanning speech transcripts, viral hooks & audio dubs</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600/30 text-indigo-300 font-mono text-[10px] font-bold border border-indigo-500/30">
                      SCANNING
                    </span>
                  </div>
                )}

                {/* Quick 1-click YouTube Demo Samples */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-400">
                  <span className="text-slate-500">Quick Samples:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
                      setVideoUrl(sample);
                      handleAnalyzeVideo(sample);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700/80 cursor-pointer text-[11px] font-medium"
                  >
                    🎵 Rick Astley (Music)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const sample = "https://www.youtube.com/watch?v=UF8uR6Z6KLc";
                      setVideoUrl(sample);
                      handleAnalyzeVideo(sample);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700/80 cursor-pointer text-[11px] font-medium"
                  >
                    🎙️ Steve Jobs (Speech)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const sample = "https://www.youtube.com/watch?v=0e3GPea1Tyg";
                      setVideoUrl(sample);
                      handleAnalyzeVideo(sample);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 transition-colors border border-amber-500/30 cursor-pointer text-[11px] font-semibold flex items-center gap-1"
                  >
                    <span>🌐 MrBeast (Multi-Language Dubs)</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: Drag-and-drop dropzone */}
            {activeTab === "file" && (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
                    : selectedFile
                    ? "border-emerald-500/50 bg-emerald-500/5"
                    : "border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-950/70"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="video/mp4,video/quicktime,video/webm,video/mkv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSelectedFile(e.target.files[0]);
                    }
                  }}
                />

                <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto mb-3">
                  <UploadCloud className="w-6 h-6" />
                </div>

                {selectedFile ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-emerald-400">{selectedFile.name}</p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • Click to replace file
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-200">
                      Drag & drop your video here, or <span className="text-indigo-400 underline">browse</span>
                    </p>
                    <p className="text-xs text-slate-500">Supports MP4, MOV, WebM up to 500MB</p>
                  </div>
                )}
              </div>
            )}

            {/* AI Video Intelligence & Clip Count Suggestion Card */}
            {analysisReport && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/50 via-slate-900 to-indigo-950/40 border border-indigo-500/40 space-y-3 animate-in fade-in duration-300">
                <div className="flex items-start gap-3">
                  {analysisReport.thumbnailUrl && (
                    <img
                      src={analysisReport.thumbnailUrl}
                      alt={analysisReport.title}
                      className="w-20 h-14 object-cover rounded-xl border border-slate-700 shrink-0 shadow-md"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-bold text-white truncate leading-snug">{analysisReport.title}</h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span>Total Length: <strong className="text-indigo-300 font-mono">{analysisReport.durationFormatted}</strong></span>
                      <span>•</span>
                      <span className="text-emerald-400 font-medium">Deep Transcript Analyzed</span>
                    </div>
                  </div>
                </div>

                {/* AI Suggestion & Maximum Clips Capacity Box */}
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs font-bold text-amber-300">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>AI Recommendation: {analysisReport.suggestedCount} Viral Clips</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] border border-emerald-500/30">
                        Max Possible: ~{analysisReport.maxPossibleClips || 15} Clips (30s-180s)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{analysisReport.reasoning}</p>
                    <p className="text-[10px] text-indigo-300">
                      💡 Aap chahein toh neeche manual count (e.g. 7, 10, 15) bhi daal sakte hain ya poori video ki saari clips (&ldquo;All Clips&rdquo;) chun sakte hain.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setClipCount(analysisReport.suggestedCount)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shadow-md cursor-pointer transition-all"
                    >
                      Top {analysisReport.suggestedCount} Clips
                    </button>
                    <button
                      type="button"
                      onClick={() => setClipCount("all")}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white text-xs font-semibold whitespace-nowrap shadow-md cursor-pointer transition-all"
                    >
                      All Possible Clips
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Multi-Language Dubbed Audio Track Selector (Always Visible, Defaults to Hindi) */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-indigo-950/40 to-purple-950/20 border-2 border-amber-500/40 space-y-3 animate-in fade-in duration-300 shadow-xl shadow-amber-500/5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-sm shadow-inner">
                    <Languages className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-white flex items-center gap-2 flex-wrap">
                      <span>Clip Audio Language</span>
                      {isDetectingAudio ? (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[10px] font-bold flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Scanning Video Languages...</span>
                        </span>
                      ) : detectedAudioTracks.length > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase tracking-wide">
                          {detectedAudioTracks.length} {detectedAudioTracks.length === 1 ? "Language" : "Languages"} Detected
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                          Auto Default: 🇮🇳 Hindi
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] text-amber-200/90 mt-0.5">
                      Clip kis language me banani hai select karein — agar kuch select nahi karenge to automatically <strong>Hindi</strong> me banegi.
                    </p>
                  </div>
                </div>
              </div>

              {/* Dubbed Language Pills */}
              <div className="flex flex-wrap gap-2 pt-1 max-h-36 overflow-y-auto pr-1">
                {(detectedAudioTracks.length > 0
                  ? [
                      ...(detectedAudioTracks.some((t) => t.code === "hi")
                        ? []
                        : [{ code: "hi", name: "Hindi (हिन्दी Auto)", flag: "🇮🇳" }]),
                      ...detectedAudioTracks,
                      { code: "default", name: "Original Audio", flag: "🌐" },
                    ]
                  : [
                      { code: "hi", name: "Hindi (हिन्दी Auto Default)", flag: "🇮🇳" },
                      { code: "en", name: "English", flag: "🇺🇸" },
                      { code: "default", name: "Original Audio", flag: "🌐" },
                      { code: "gu", name: "Gujarati (ગુજરાતી)", flag: "🇮🇳" },
                      { code: "mr", name: "Marathi (मराठी)", flag: "🇮🇳" },
                      { code: "ta", name: "Tamil (தமிழ்)", flag: "🇮🇳" },
                      { code: "es", name: "Spanish (Español)", flag: "🇪🇸" },
                    ]
                ).map((trk) => {
                  const isSelected = selectedAudioLang === trk.code;
                  return (
                    <button
                      key={trk.code}
                      type="button"
                      onClick={() => {
                        setSelectedAudioLang(trk.code);
                        setSelectedAudioLangName(trk.name);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-amber-400 text-black shadow-lg shadow-amber-400/30 scale-105 font-bold"
                          : "bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <span className="text-sm">{trk.flag}</span>
                      <span>{trk.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 ml-0.5 text-black" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                <span className="text-slate-300">
                  Selected Language: <strong className="text-amber-300 font-bold">{selectedAudioLangName}</strong>
                </span>
                <span className="text-emerald-400 font-medium">
                  ✓ Default: Hindi (falls back to original if Hindi dub unavailable)
                </span>
              </div>
            </div>

            {/* Customization Options: Clip Count & 9:16 Framing Mode */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
              {/* Option 1: Clip Count Selection */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <span>Kitni Viral Clips Banani Hain?</span>
                    </label>
                    <p className="text-[11px] text-slate-400">
                      {clipCount === "all"
                        ? "AI poori video ko 0:00 se aakhri second tak scan karke consecutive human story chapters banayega (Full Video Coverage)."
                        : `AI poori video scan karke top ${clipCount} highest retention moments dega.`}
                    </p>
                  </div>

                  {/* Clip Count Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setClipCount("all");
                        setCustomClipCountInput("");
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        clipCount === "all"
                          ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/40 border border-indigo-400/40 font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <span>🌟 All Clips (Full Video 0:00 to End)</span>
                    </button>
                    {[3, 5, 8, 12].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setClipCount(num);
                          setCustomClipCountInput(num.toString());
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          clipCount === num
                            ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {num} Clips
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual Custom Clip Count Input & Max Available Indicator */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800/60 text-xs">
                  <span className="text-slate-400 text-[11px]">Ya Manual Count likhein:</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      placeholder="e.g. 7"
                      value={customClipCountInput}
                      onChange={(e) => {
                        setCustomClipCountInput(e.target.value);
                        const n = parseInt(e.target.value, 10);
                        if (!isNaN(n) && n > 0) {
                          setClipCount(n);
                        } else if (e.target.value === "") {
                          setClipCount("all");
                        }
                      }}
                      className="w-20 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <span className="text-slate-300 text-[11px]">Clips</span>
                  </div>
                  {analysisReport?.maxPossibleClips && (
                    <span className="text-[11px] text-emerald-400 font-mono sm:ml-auto">
                      💡 Is video se Maximum ~{analysisReport.maxPossibleClips} clips (30s-180s) ban sakti hain.
                    </span>
                  )}
                </div>
              </div>

              {/* Option 2: 9:16 Framing Format (Zero Cut vs Crop Zoom) */}
              <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <span>9:16 Framing Format:</span>
                    <span className="text-[10px] text-emerald-400 font-medium">Nothing Cut Off</span>
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Smart Fit mode mein 100% video dikhta hai — speakers ya text cut nahi hote.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setFitMode("smart_fit")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      fitMode === "smart_fit"
                        ? "bg-emerald-600 text-white font-semibold shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Smart Fit (Zero Cut)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode("portrait_fill")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      fitMode === "portrait_fill"
                        ? "bg-indigo-600 text-white font-semibold shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Full Zoom 9:16</span>
                  </button>
                </div>
              </div>

              {/* Option 3: Clip Duration / Length Preference (30 seconds to 3 Minutes) */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Clip Ki Length Kitni Rakhni Hai?</span>
                      <span className="text-[10px] text-emerald-400 font-mono">(30s se 3 Min)</span>
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Auto human conversational story rhythm banata hai, ya specific time duration chunein.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                    {[
                      { key: "auto", label: "⚡ Auto (45-90s Story) - Recommended" },
                      { key: "30_60", label: "⏱️ 30s-60s (Quick Short)" },
                      { key: "60_120", label: "⏱️ 1-2 Mins (Story Chapter)" },
                      { key: "120_180", label: "⏱️ 2-3 Mins (Deep Dive Story)" },
                      { key: "custom", label: "🎯 Custom (30s-180s)" },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDurationPreference(opt.key as any)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          durationPreference === opt.key
                            ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Target Duration Input */}
                {durationPreference === "custom" && (
                  <div className="flex items-center gap-3 pt-1 animate-in fade-in">
                    <span className="text-[11px] text-slate-300">Target Duration (30s - 180s):</span>
                    <input
                      type="number"
                      min={30}
                      max={180}
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                      className="w-20 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <span className="text-[11px] text-slate-400">seconds (e.g. 60s ya 120s)</span>
                  </div>
                )}
              </div>

              {/* Option 4: Export Quality Option (720p HD, 1080p Full HD, 4K Ultra) */}
              <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <span>Export Video Quality:</span>
                    <span className="text-[10px] text-amber-400 font-mono uppercase">{quality} (HD)</span>
                  </label>
                  <p className="text-[11px] text-slate-400">
                    YouTube Shorts & Reels ke liye 1080p recommended hai. Fast render ke liye 720p ya maximum crisp ke liye 4K chun sakte hain.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  {[
                    { key: "720p", label: "720p HD" },
                    { key: "1080p", label: "1080p Full HD" },
                    { key: "4k", label: "4K Ultra HD" },
                  ].map((q) => (
                    <button
                      key={q.key}
                      type="button"
                      onClick={() => setQuality(q.key as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        quality === q.key
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Features footer */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>100% Watermark Free</span>
                </div>
                <div className="flex items-center gap-1.5 text-indigo-400 text-[11px]">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Complete Sentence Timestamps (No Cut Mid-Sentence)</span>
                </div>
              </div>
            </div>

            {/* Timing Mode: Auto AI vs Manual Time Range Selector */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Clip Generation Mode:</span>
                    <span className="text-[10px] text-indigo-300 font-mono">
                      {clipMode === "auto" ? "⚡ AI Auto Viral Analysis" : "⏱️ Manual Custom Timestamps"}
                    </span>
                  </label>
                  <p className="text-[11px] text-slate-400">
                    {clipMode === "auto"
                      ? "AI poori video scan karke natural thought boundaries ke mutabik viral clips banayega."
                      : "Apna manpasand Start & End time enter karein — exact usi time ki 9:16 clip banegi."}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setClipMode("auto")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      clipMode === "auto"
                        ? "bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/30"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>⚡ Auto AI (Default)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setClipMode("manual")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      clipMode === "manual"
                        ? "bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/30"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-emerald-300" />
                    <span>⏱️ Manual Time</span>
                  </button>
                </div>
              </div>

              {/* Manual Time Input Fields */}
              {clipMode === "manual" && (
                <div className="pt-2 border-t border-slate-800/80 space-y-3 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                        <span>▶ Start Time</span>
                        <span className="text-slate-500 font-normal">(MM:SS ya seconds, e.g. 00:45)</span>
                      </label>
                      <input
                        type="text"
                        value={manualStartTime}
                        onChange={(e) => setManualStartTime(e.target.value)}
                        placeholder="e.g. 00:45"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                        <span>⏹ End Time</span>
                        <span className="text-slate-500 font-normal">(MM:SS ya seconds, e.g. 01:25)</span>
                      </label>
                      <input
                        type="text"
                        value={manualEndTime}
                        onChange={(e) => setManualEndTime(e.target.value)}
                        placeholder="e.g. 01:25"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                  </div>

                  {/* Preset Helper Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-400">
                    <span className="text-slate-500">Quick Duration:</span>
                    {[30, 45, 60].map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => {
                          const start = manualStartTime.trim() || "00:00";
                          setManualStartTime(start);
                          let s = 0;
                          if (start.includes(":")) {
                            const [m, sec] = start.split(":").map(Number);
                            s = (m || 0) * 60 + (sec || 0);
                          } else {
                            s = parseFloat(start) || 0;
                          }
                          const endSec = s + dur;
                          const mm = Math.floor(endSec / 60).toString().padStart(2, "0");
                          const ss = Math.floor(endSec % 60).toString().padStart(2, "0");
                          setManualEndTime(`${mm}:${ss}`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700 cursor-pointer font-medium"
                      >
                        +{dur}s Short
                      </button>
                    ))}
                    <span className="text-[10px] text-amber-300 ml-auto">
                      *Blank chhodne par AI automatically clips banayega.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            <div className="pt-1">
              <button
                onClick={handleStartProcessing}
                disabled={isProcessing || (!selectedFile && !videoUrl.trim())}
                className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white font-semibold text-sm shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {clipMode === "manual" && manualStartTime && manualEndTime
                        ? `Cutting Custom Clip (${manualStartTime} - ${manualEndTime})...`
                        : clipCount === "all"
                        ? "Analyzing Full Video & Generating All Possible Story Chapters (0:00 to End)..."
                        : `Analyzing Video & Generating Top ${clipCount} Clips...`}
                    </span>
                  </>
                ) : clipMode === "manual" && manualStartTime && manualEndTime ? (
                  <>
                    <Clock className="w-4 h-4 text-emerald-300" />
                    <span>Cut Custom Clip ({manualStartTime} - {manualEndTime}) in 9:16</span>
                  </>
                ) : clipCount === "all" ? (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Generate ALL Possible Viral Clips (Full Video 0:00 to End - 9:16 Smart Fit)</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Top {clipCount} Viral 9:16 Shorts (Smart Fit - Zero Cut)</span>
                  </>
                )}
              </button>
            </div>

            {/* Live Pipeline Progress Tracker (Active during processing) */}
            {isProcessing && (
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-4 animate-in fade-in duration-300">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-indigo-400 font-semibold">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>AI Video Pipeline Active</span>
                  </div>
                  <span className="text-slate-400 font-mono">{pipelineProgress}%</span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-500"
                    style={{ width: `${pipelineProgress}%` }}
                  />
                </div>

                {/* Step list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {stages.map((stg, idx) => {
                    const isDone = pipelineStage > idx;
                    const isCurrent = pipelineStage === idx;
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                          isDone
                            ? "border-emerald-500/20 bg-emerald-500/5 text-slate-300"
                            : isCurrent
                            ? "border-indigo-500/40 bg-indigo-500/10 text-white font-medium"
                            : "border-slate-900 bg-slate-950/40 text-slate-600"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : isCurrent ? (
                          <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0 mt-0.5" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-slate-700 flex items-center justify-center shrink-0 text-[10px] text-slate-600">
                            {idx + 1}
                          </div>
                        )}
                        <div className="leading-tight">
                          <p className="font-semibold">{stg.title}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{stg.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Processed Clips Gallery */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-indigo-400" />
                <h2 className="text-xl font-bold text-white tracking-tight">Generated 9:16 Shorts Gallery</h2>
              </div>
              <p className="text-xs text-slate-400">
                100% Watermark-Free • Smart 9:16 Fit (Zero Cut) • Dynamic Subtitles
              </p>
            </div>
            <div className="text-xs text-slate-400">
              Total clips: <span className="text-indigo-400 font-semibold">{clips.length}</span>
            </div>
          </div>

          {/* Batch Cut All Clips & Overall Loading Progress Section */}
          {clips.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-950/70 via-slate-900 to-purple-950/40 border border-indigo-500/30 space-y-3.5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>Batch 9:16 Render (All Clips In One Click)</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-[10px] border border-indigo-500/30">
                        {clips.filter((c) => c.videoUrl).length} / {clips.length} Cut Ready
                      </span>
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    Ek sath saare clips ko high-speed FFmpeg se 9:16 vertical render karein — overall loading % live dikhega.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleBatchCutAllClips}
                  disabled={isBatchCutting}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  {isBatchCutting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Batch Rendering... ({batchProgress}%)</span>
                    </>
                  ) : (
                    <>
                      <Scissors className="w-4 h-4 text-emerald-200" />
                      <span>⚡ Batch Cut All {clips.length} Clips (Overall %)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Overall Batch Progress Bar */}
              {isBatchCutting && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-indigo-300 font-semibold truncate max-w-md">{batchStage}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {batchEtaText && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
                          ⏱️ {batchEtaText}
                        </span>
                      )}
                      <span className="text-amber-300 font-mono font-bold text-sm">{batchProgress}%</span>
                    </div>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700/80 p-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-300 shadow-sm"
                      style={{ width: `${Math.max(5, batchProgress)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {clips.length === 0 ? (
            <div className="border border-dashed border-slate-800 rounded-3xl p-12 text-center bg-slate-900/20">
              <Film className="w-8 h-8 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-300">No clips processed yet</p>
              <p className="text-xs text-slate-500 mt-1">Paste a YouTube URL above to generate your first set of viral shorts.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Folder Controls Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm shadow-md">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Folder className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Video Project Folders</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">
                        {Object.keys(
                          clips.reduce<Record<string, boolean>>((acc, c) => {
                            const k = c.folderName || (c.youtubeId ? `Video_${c.youtubeId}` : "default_project");
                            acc[k] = true;
                            return acc;
                          }, {})
                        ).length} Folders
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Kisi bhi folder ko click karke uske andar ke clips dekhein ya render karein.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const allKeys = Object.keys(
                        clips.reduce<Record<string, boolean>>((acc, c) => {
                          const k = c.folderName || (c.youtubeId ? `Video_${c.youtubeId}` : "default_project");
                          acc[k] = true;
                          return acc;
                        }, {})
                      );
                      setAllFoldersOpen(allKeys, true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Open All Folders</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const allKeys = Object.keys(
                        clips.reduce<Record<string, boolean>>((acc, c) => {
                          const k = c.folderName || (c.youtubeId ? `Video_${c.youtubeId}` : "default_project");
                          acc[k] = true;
                          return acc;
                        }, {})
                      );
                      setAllFoldersOpen(allKeys, false);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Folder className="w-3.5 h-3.5 text-amber-400" />
                    <span>Close All Folders</span>
                  </button>
                </div>
              </div>

              {/* Folders List */}
              {Object.entries(
                clips.reduce<Record<string, { folderName: string; videoTitle?: string; clips: ClipItem[] }>>((acc, clip) => {
                  const key = clip.folderName || (clip.youtubeId ? `Video_${clip.youtubeId}` : (clip.videoTitle ? clip.videoTitle.replace(/[^a-zA-Z0-9_-]/g, "_") : "default_project"));
                  if (!acc[key]) {
                    acc[key] = {
                      folderName: clip.folderName || key,
                      videoTitle: clip.videoTitle || key.replace(/_/g, " "),
                      clips: [],
                    };
                  }
                  acc[key].clips.push(clip);
                  return acc;
                }, {})
              ).map(([folderKey, group]) => {
                const folderReadyCount = group.clips.filter((c) => c.videoUrl).length;
                const folderTotalCount = group.clips.length;
                const folderPercent = folderTotalCount > 0 ? Math.round((folderReadyCount / folderTotalCount) * 100) : 0;
                const isFolderOpen = openFolders[folderKey] === true;

                return (
                  <div
                    key={folderKey}
                    className={`rounded-3xl border transition-all duration-200 backdrop-blur-sm shadow-xl overflow-hidden ${
                      isFolderOpen
                        ? "bg-slate-900/60 border-indigo-500/40 ring-1 ring-indigo-500/20"
                        : "bg-slate-900/40 border-slate-800/90 hover:border-indigo-500/30 hover:bg-slate-900/60"
                    }`}
                  >
                    {/* FOLDER EXTERIOR / HEADER CARD (Clickable to Toggle Open/Close) */}
                    <div 
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleFolder(folderKey);
                        }
                      }}
                      onClick={() => toggleFolder(folderKey)}
                      className="p-5 sm:p-6 cursor-pointer select-none space-y-3.5 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 rounded-3xl"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Left: Folder Icon, Title & Disk Path */}
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform ${
                            isFolderOpen 
                              ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white scale-105 shadow-indigo-600/30" 
                              : folderPercent === 100
                              ? "bg-emerald-950/80 border border-emerald-500/40 text-emerald-400"
                              : "bg-slate-800/90 border border-slate-700/80 text-amber-400"
                          }`}>
                            {isFolderOpen ? (
                              <FolderOpen className="w-6 h-6 text-white" />
                            ) : (
                              <Folder className="w-6 h-6" />
                            )}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight hover:text-indigo-300 transition-colors">
                                {group.videoTitle || group.folderName}
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono text-xs font-semibold">
                                Total: {folderTotalCount}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold">
                                ✅ {folderReadyCount} Ready
                              </span>
                              {folderTotalCount - folderReadyCount > 0 && (
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold">
                                  ⏳ {folderTotalCount - folderReadyCount} Pending
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-slate-400 flex-wrap">
                              <span className="text-slate-400">📁 Disk Location:</span>
                              <code className="text-amber-300 font-semibold bg-slate-950/90 px-2 py-0.5 rounded-md border border-slate-800 font-mono text-[11px]">
                                public/clips/{group.folderName}/
                              </code>
                            </div>
                          </div>
                        </div>

                        {/* Right: OUTSIDE LOADING / RENDER PERCENTAGE + ACTION BUTTONS */}
                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className="flex flex-wrap items-center gap-2.5 pt-2 lg:pt-0"
                        >
                          {/* Outside Loading Percentage Bar & ETA Badge */}
                          <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-slate-950/90 border border-slate-800/90 shadow-sm">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] gap-2.5">
                                <span className="text-slate-400 font-semibold">
                                  {activeBatchFolderKey === folderKey && isBatchCutting
                                    ? `Rendering (${batchEtaText || "calculating..."})`
                                    : pausedFolders[folderKey]
                                    ? "⏸️ Paused"
                                    : "Folder Render %:"}
                                </span>
                                <span className={`font-mono font-extrabold ${
                                  folderPercent === 100 ? "text-emerald-400" : folderPercent > 0 ? "text-amber-400" : "text-slate-400"
                                }`}>
                                  {activeBatchFolderKey === folderKey && isBatchCutting ? `${batchProgress}%` : `${folderPercent}%`}
                                </span>
                              </div>
                              <div className="w-28 sm:w-36 h-2 rounded-full bg-slate-800 overflow-hidden p-0.5">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    folderPercent === 100
                                      ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                                      : pausedFolders[folderKey]
                                      ? "bg-amber-500"
                                      : (folderPercent > 0 || activeBatchFolderKey === folderKey)
                                      ? "bg-gradient-to-r from-indigo-500 to-amber-400"
                                      : "bg-slate-700"
                                  }`}
                                  style={{
                                    width: `${Math.max(
                                      5,
                                      activeBatchFolderKey === folderKey && isBatchCutting ? batchProgress : folderPercent
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Pause / Resume / Render Pending Button */}
                          {activeBatchFolderKey === folderKey && isBatchCutting ? (
                            <button
                              type="button"
                              onClick={() => handlePauseFolder(folderKey)}
                              className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                              title="Pause rendering clips in this folder"
                            >
                              <Pause className="w-3.5 h-3.5 text-amber-400" />
                              <span>Pause</span>
                            </button>
                          ) : folderTotalCount - folderReadyCount > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleBatchCutFolderClips(group.clips, group.videoTitle || group.folderName, folderKey)}
                              disabled={isBatchCutting}
                              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-sm ${
                                pausedFolders[folderKey]
                                  ? "bg-emerald-600/25 hover:bg-emerald-600/35 text-emerald-300 border-emerald-500/40"
                                  : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                              }`}
                              title={pausedFolders[folderKey] ? "Resume rendering remaining clips" : "Cut all pending clips in this folder"}
                            >
                              {pausedFolders[folderKey] ? (
                                <>
                                  <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                                  <span>Resume ({folderTotalCount - folderReadyCount} left)</span>
                                </>
                              ) : (
                                <>
                                  <Scissors className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Render ({folderReadyCount}/{folderTotalCount})</span>
                                </>
                              )}
                            </button>
                          ) : null}

                          {/* Delete Entire Folder Button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteFolder(folderKey, group.videoTitle || group.folderName)}
                            className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                            title="Delete entire folder and all its clips"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          {/* Manual Toggle Open / Close Button */}
                          <button
                            type="button"
                            onClick={() => toggleFolder(folderKey)}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-md ${
                              isFolderOpen
                                ? "bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-600/40"
                                : "bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:opacity-95 shadow-indigo-600/25"
                            }`}
                          >
                            {isFolderOpen ? (
                              <>
                                <Folder className="w-3.5 h-3.5" />
                                <span>Close Folder</span>
                                <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <FolderOpen className="w-3.5 h-3.5" />
                                <span>Open Folder ({folderTotalCount})</span>
                                <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* INSIDE: CLIPS GRID (Only displayed when Folder is Open!) */}
                    {isFolderOpen && (
                      <div className="p-5 sm:p-6 pt-2 border-t border-slate-800/80 space-y-6 animate-in fade-in duration-200 bg-slate-950/30">
                        <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-2">
                          <p className="flex items-center gap-1.5 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Folder Unlocked: {folderTotalCount} Viral Clips Available Inside</span>
                          </p>
                          <span className="text-[11px] font-mono text-slate-500">
                            Folder: public/clips/{group.folderName}/
                          </span>
                        </div>

                        {/* Clips Grid for this folder */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                          {group.clips.map((clip) => (
                <div
                  key={clip.id}
                  className="group bg-slate-900/70 hover:bg-slate-900/90 border border-white/[0.08] hover:border-indigo-500/50 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between ring-1 ring-white/5"
                >
                  {/* 9:16 Thumbnail Preview */}
                  <div 
                    onClick={() => setActivePreviewClip(clip)}
                    className="relative aspect-[9/13] bg-gradient-to-br from-indigo-950/50 via-slate-900 to-black overflow-hidden cursor-pointer flex items-center justify-center"
                  >
                    {/* Thumbnail if available */}
                    {clip.thumbnailUrl ? (
                      <img
                        src={clip.thumbnailUrl}
                        alt={clip.title}
                        className="absolute inset-0 w-full h-full object-cover scale-105 group-hover:scale-110 transition-transform duration-500 opacity-80"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-radial from-indigo-500/15 via-transparent to-black/80" />
                    )}

                    {/* Dark gradient vignette */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/75 pointer-events-none" />

                    {/* Top left badge: Senior Editor Best Moment Category */}
                    <div className={`absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md shadow-lg border ${
                      clip.momentType === 'reveal' ? 'bg-amber-950/90 border-amber-500/50 text-amber-300' :
                      clip.momentType === 'action' ? 'bg-violet-950/90 border-violet-500/50 text-violet-300' :
                      clip.momentType === 'pricing' ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300' :
                      clip.momentType === 'warning' ? 'bg-rose-950/90 border-rose-500/50 text-rose-300' :
                      clip.momentType === 'hack' ? 'bg-cyan-950/90 border-cyan-500/50 text-cyan-300' :
                      'bg-indigo-950/90 border-indigo-500/50 text-indigo-300'
                    }`}>
                      <span>{clip.momentBadge || "🔥 Best Moment"}</span>
                    </div>

                    {/* Top right badges: YouTube Viral Chance, Virality Score & Delete */}
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 flex-wrap justify-end">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-black backdrop-blur-md shadow-md">
                        <span>🚀 {clip.youtubeViralChance || 95}% YT</span>
                      </div>
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 border border-amber-500/50 text-amber-300 text-xs font-black backdrop-blur-md shadow-md">
                        <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span>{clip.viralScore}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteClip(clip.id, e)}
                        className="p-1.5 rounded-full bg-black/70 hover:bg-rose-600 text-slate-400 hover:text-white transition-all backdrop-blur-md border border-slate-700/80 shadow-md cursor-pointer"
                        title="Delete clip from database"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Status badge: Cut MP4 Ready vs Live Cut % */}
                    <div className={`absolute top-10 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md border shadow-md ${
                      clip.videoUrl 
                        ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300' 
                        : cuttingProgressMap[clip.id]
                        ? 'bg-amber-950/90 border-amber-500/50 text-amber-300 animate-pulse'
                        : queuedClipIds.includes(clip.id)
                        ? 'bg-indigo-950/90 border-indigo-500/50 text-indigo-300'
                        : 'bg-black/70 border-white/10 text-slate-300'
                    }`}>
                      {clip.videoUrl ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>MP4 Ready ✓</span>
                        </>
                      ) : cuttingProgressMap[clip.id] ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
                          <span>Cutting {cuttingProgressMap[clip.id]}%</span>
                        </>
                      ) : queuedClipIds.includes(clip.id) ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
                          <span>Queued • 0%</span>
                        </>
                      ) : (
                        <span>Pending Cut (0%)</span>
                      )}
                    </div>

                    {/* Duration badge */}
                    <div className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 border border-white/10 text-slate-200 text-[11px] font-mono backdrop-blur-md">
                      <Clock className="w-3 h-3 text-indigo-400" />
                      <span>{clip.durationSeconds}s ({clip.startTime} - {clip.endTime})</span>
                    </div>

                    {/* Audio Dub badge if not default */}
                    {clip.audioLanguage && clip.audioLanguage !== "default" && (
                      <div className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/85 text-amber-300 text-[10px] font-semibold border border-amber-500/40 backdrop-blur-md">
                        <Globe className="w-3 h-3 text-amber-400" />
                        <span>{clip.audioLanguageName || clip.audioLanguage.toUpperCase()}</span>
                      </div>
                    )}

                    {/* Center play icon overlay */}
                    <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 text-white flex items-center justify-center backdrop-blur-md shadow-2xl shadow-indigo-600/40 group-hover:scale-115 transition-transform z-10 ring-1 ring-white/30">
                      <Play className="w-6 h-6 ml-0.5 fill-white" />
                    </div>

                    {/* Subtitle preview teaser */}
                    <div className="absolute bottom-11 inset-x-4 text-center z-10">
                      <span className="px-3 py-1 rounded-lg bg-black/90 text-[11px] font-extrabold text-amber-300 uppercase tracking-wide border border-amber-400/30 line-clamp-1 shadow-lg">
                        {clip.hook.substring(0, 38)}...
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      {/* Multi-Part Series Badge & Pace indicator */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {clip.partBadge && (
                          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[10px] font-black uppercase tracking-wide">
                            <span>{clip.partBadge}</span>
                          </div>
                        )}
                        {clip.speechSpeed && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-semibold">
                            <span>⚡ {clip.speechSpeed} WPM Pace</span>
                          </div>
                        )}
                        {clip.folderName && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-950/70 border border-indigo-500/30 text-indigo-300 text-[10px] font-mono" title={`Saved in public/clips/${clip.folderName}/`}>
                            <span>📁 {clip.folderName.length > 18 ? clip.folderName.substring(0, 18) + "..." : clip.folderName}</span>
                          </div>
                        )}
                      </div>

                      <h3 className="text-sm font-extrabold text-white leading-snug line-clamp-2">
                        {clip.title}
                      </h3>

                      {/* Hook Quote Box */}
                      <div className="p-2.5 rounded-xl bg-indigo-950/40 border-l-2 border-l-indigo-400 border-y border-r border-indigo-500/20 text-xs text-indigo-200">
                        <span className="text-[10px] font-black uppercase text-indigo-400 block mb-0.5">🪝 Curiosity Hook (0-3s):</span>
                        <p className="font-semibold line-clamp-2">&ldquo;{clip.hookQuote || clip.hook}&rdquo;</p>
                      </div>

                      {/* Climax / Turning Point Box */}
                      {clip.climaxQuote && clip.climaxQuote !== clip.hookQuote && (
                        <div className="p-2.5 rounded-xl bg-purple-950/30 border-l-2 border-l-purple-400 border-y border-r border-purple-500/20 text-xs text-purple-200">
                          <span className="text-[10px] font-black uppercase text-purple-400 block mb-0.5">💥 Climax & Turning Point:</span>
                          <p className="line-clamp-2">&ldquo;{clip.climaxQuote}&rdquo;</p>
                        </div>
                      )}

                      {/* Multi-Part Suspense Cliffhanger Loop */}
                      {clip.cliffhangerTeaser && (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 space-y-0.5">
                          <span className="font-bold text-amber-400 block text-[10px] uppercase flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-400" />
                            <span>Suspense Loop (Part 2 Curiosity):</span>
                          </span>
                          <p className="line-clamp-2 leading-relaxed font-medium">{clip.cliffhangerTeaser}</p>
                        </div>
                      )}

                      {/* YouTube Shorts Algorithm Prediction Box */}
                      <div className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-emerald-500/30 text-[11px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-200 font-bold flex items-center gap-1">
                            <span>🚀 YT Shorts Retention:</span>
                          </span>
                          <span className="text-emerald-400 font-mono font-black text-xs">
                            {clip.youtubeViralChance || 95}% (Viral Tier)
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                          {clip.youtubeViralReason || "High-retention 0-3s hook creates instant open loop with cliffhanger forcing completion."}
                        </p>
                      </div>
                      
                      {/* OpusClip Virality Mini Breakdown */}
                      <div className="pt-1 space-y-1.5 text-[10px]">
                        <div className="flex items-center justify-between text-slate-400">
                          <span>🪝 Hook Impact</span>
                          <span className="text-amber-300 font-mono font-bold">{clip.hookScore || 96}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full" style={{ width: `${clip.hookScore || 96}%` }} />
                        </div>

                        <div className="flex items-center justify-between text-slate-400">
                          <span>📈 Retention Flow</span>
                          <span className="text-indigo-300 font-mono font-bold">{clip.flowScore || 94}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-400 rounded-full" style={{ width: `${clip.flowScore || 94}%` }} />
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                        {clip.explanation}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setActivePreviewClip(clip);
                          setModalTab("watch");
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white shadow-md shadow-indigo-600/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Watch</span>
                      </button>

                      <button
                        onClick={() => {
                          setActivePreviewClip(clip);
                          setModalTab("edit");
                        }}
                        className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-sm"
                        title="Edit & Re-trim Clip Timings, Title & Quality"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveEditPlanClip(clip)}
                        className="py-2.5 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-sm"
                        title="Open 10-Point Hinglish Viral YouTube Shorts Editing Plan"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Plan</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSeoClip(clip)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-sm"
                        title="Generate 10 Viral Titles, Descriptions, 15 Hashtags & SEO Keywords"
                      >
                        <Flame className="w-3.5 h-3.5 text-emerald-400" />
                        <span>SEO</span>
                      </button>

                      <button
                        onClick={() => setActiveDownloadClip(clip)}
                        disabled={cuttingClipId === clip.id}
                        className={`py-2.5 px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                          clip.videoUrl
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white border-emerald-400/40 shadow-emerald-600/25"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                        } disabled:opacity-50`}
                        title="Choose Quality & Subtitles to Download MP4"
                      >
                        {cuttingClipId === clip.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                            <span className="text-indigo-300 font-mono font-bold">
                              {cuttingProgressMap[clip.id] ? `${cuttingProgressMap[clip.id]}%` : "Cutting..."}
                            </span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>{clip.videoUrl ? "Download MP4" : "Cut & Download"}</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          const fullPost = `${clip.title}\n\n${clip.hook}\n\n${(clip.hashtags || ["#shorts", "#viral", "#trending", "#reels"]).join(" ")}`;
                          navigator.clipboard?.writeText(fullPost);
                          showToast("success", "Copied to Clipboard!", "Viral title, 0-3s curiosity hook & trending hashtags copied.");
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                        title="Copy Viral Title & Hashtags"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
                        </div>

                        {/* Bottom Collapse Button */}
                        <div className="text-center pt-2">
                          <button
                            type="button"
                            onClick={() => toggleFolder(folderKey)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700/80 transition-colors cursor-pointer"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Close & Collapse Folder [{group.videoTitle || group.folderName}]</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Remotion 9:16 Interactive Video Player Modal */}
      {activePreviewClip && (
        <RemotionClipPlayer
          clip={activePreviewClip}
          initialTab={modalTab}
          onClose={() => setActivePreviewClip(null)}
          onClipUpdated={(updatedClip) => {
            setActivePreviewClip(updatedClip);
            setClips((prev) =>
              prev.map((c) => (c.id === updatedClip.id ? { ...c, ...updatedClip } : c))
            );
          }}
        />
      )}

      {/* Modular Viral YouTube Shorts Editing Plan Modal */}
      <ShortsEditPlanModal
        clip={activeEditPlanClip}
        isOpen={!!activeEditPlanClip}
        onClose={() => setActiveEditPlanClip(null)}
      />

      {/* Modular YouTube Shorts SEO Expert Modal */}
      <YouTubeSeoModal
        clip={activeSeoClip}
        isOpen={!!activeSeoClip}
        onClose={() => setActiveSeoClip(null)}
      />

      {/* Export & Download Options Modal (Quality + Subtitles ON/OFF) */}
      <DownloadOptionsModal
        clip={activeDownloadClip}
        isOpen={!!activeDownloadClip}
        fallbackVideoUrl={videoUrl}
        defaultQuality={quality}
        defaultFitMode={fitMode}
        onClose={() => setActiveDownloadClip(null)}
        onSuccessToast={(msg) => showToast("success", "Download Ready! ⬇️", msg)}
      />

      {/* Pricing Modal */}
      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        onSuccessDemo={() => {
          showToast("success", "Unlimited Credits Active", "Enjoy lifetime free 1080p rendering and AI clip extraction!");
        }}
      />

      {/* Sleek Floating Glassmorphic Toasts */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-2xl backdrop-blur-xl border flex items-start gap-3 transition-all duration-300 animate-in slide-in-from-top-3 fade-in ${
              toast.type === "success"
                ? "bg-slate-900/95 border-emerald-500/40 text-emerald-200 shadow-emerald-950/40"
                : toast.type === "error"
                ? "bg-slate-900/95 border-rose-500/40 text-rose-200 shadow-rose-950/40"
                : toast.type === "warning"
                ? "bg-slate-900/95 border-amber-500/40 text-amber-200 shadow-amber-950/40"
                : "bg-slate-900/95 border-indigo-500/40 text-indigo-200 shadow-indigo-950/40"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
              {toast.type === "error" && <AlertCircle className="w-5 h-5 text-rose-400" />}
              {toast.type === "warning" && <AlertCircle className="w-5 h-5 text-amber-400" />}
              {toast.type === "info" && <Sparkles className="w-5 h-5 text-indigo-400" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white tracking-tight">{toast.title}</p>
              {toast.description && (
                <p className="text-[11px] text-slate-300/90 leading-relaxed mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-slate-400 hover:text-white shrink-0 p-1 rounded-lg transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
