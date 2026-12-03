import { spawn, ChildProcess } from "child_process";
import path from "path";
import fs from "fs";
import os from "os";
import { updateClipVideoUrl } from "@/lib/db";

export interface QueueClipJob {
  id: string;
  title: string;
  videoUrl: string;
  startSeconds: number;
  endSeconds: number;
  fitMode: string;
  audioLanguage: string;
  quality: string;
  folderName: string;
  folderKey: string;
  folderTitle: string;
  captions?: { word: string; start: number; end: number }[];
}

interface BatchQueueState {
  version: number;
  jobs: QueueClipJob[];
  isRunning: boolean;
  activeJob: QueueClipJob | null;
  activeChild: ChildProcess | null;
  activeFolderKey: string | null;
  activeFolderTitle: string;
  currentClipPct: number;
  currentClipStage: string;
  currentClipStartTime: number;
  completedInBatch: number;
  totalInBatch: number;
  completedClipUrls: Record<string, string>;
  pausedFolders: Record<string, boolean>;
  avgSecPerClip: number;
  completedDurations: number[];
}

const g = globalThis as unknown as { __opusBatchQueue?: BatchQueueState };

function getState(): BatchQueueState {
  if (!g.__opusBatchQueue || g.__opusBatchQueue.version !== 2) {
    if (g.__opusBatchQueue?.activeChild) {
      try { g.__opusBatchQueue.activeChild.kill("SIGKILL"); } catch {}
    }
    g.__opusBatchQueue = {
      version: 2,
      jobs: [],
      isRunning: false,
      activeJob: null,
      activeChild: null,
      activeFolderKey: null,
      activeFolderTitle: "",
      currentClipPct: 0,
      currentClipStage: "",
      currentClipStartTime: 0,
      completedInBatch: 0,
      totalInBatch: 0,
      completedClipUrls: {},
      pausedFolders: {},
      avgSecPerClip: 12,
      completedDurations: [],
    };
  }
  return g.__opusBatchQueue;
}

function getOutputPaths(job: QueueClipJob) {
  let cleanFolder = (job.folderName || "").trim().replace(/[\\/:\*\?"<>\|]/g, "_").replace(/\s+/g, "_");
  if (!cleanFolder) {
    const ytMatch = job.videoUrl.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
    cleanFolder = ytMatch && ytMatch[1] ? `Video_${ytMatch[1]}` : "all_clips";
  }

  let baseClipsDir = path.resolve(process.cwd(), "public", "clips");
  if (!fs.existsSync(path.resolve(process.cwd(), "public"))) {
    baseClipsDir = path.resolve(process.cwd(), "frontend", "public", "clips");
  }
  const publicClipsDir = path.join(baseClipsDir, cleanFolder);
  fs.mkdirSync(publicClipsDir, { recursive: true });

  const filename = `${job.id}_9_16.mp4`;
  return {
    outputPath: path.join(publicClipsDir, filename),
    publicClipUrl: `/clips/${cleanFolder}/${filename}`,
  };
}

function getCutterScript(): string {
  let cutterScript = path.resolve(process.cwd(), "backend", "cutter.py");
  if (!fs.existsSync(cutterScript)) {
    cutterScript = path.resolve(process.cwd(), "..", "backend", "cutter.py");
  }
  return cutterScript;
}

function runSingleJob(job: QueueClipJob, state: BatchQueueState): Promise<void> {
  return new Promise((resolve) => {
    const { outputPath, publicClipUrl } = getOutputPaths(job);

    // Already exists & valid on disk
    if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 100000) {
      const sz = fs.statSync(outputPath).size;
      state.completedClipUrls[job.id] = publicClipUrl;
      updateClipVideoUrl(job.id, publicClipUrl, sz).catch(() => {});
      resolve();
      return;
    }

    const cutterScript = getCutterScript();
    state.currentClipPct = 10;
    state.currentClipStage = `Cutting: ${job.title}`;
    state.currentClipStartTime = Date.now();

    let captionsTmpFile = "";
    if (Array.isArray(job.captions) && job.captions.length > 0) {
      try {
        captionsTmpFile = path.join(os.tmpdir(), `qsubs_${job.id}_${Date.now()}.json`);
        fs.writeFileSync(captionsTmpFile, JSON.stringify(job.captions), "utf-8");
      } catch {
        captionsTmpFile = "";
      }
    }

    const child = spawn("python", [
      cutterScript,
      job.videoUrl,
      job.startSeconds.toString(),
      job.endSeconds.toString(),
      outputPath,
      job.fitMode || "smart_fit",
      job.audioLanguage || "default",
      job.quality || "1080p",
      captionsTmpFile,
    ]);
    state.activeChild = child;

    child.stdout.on("data", (chunk: Buffer) => {
      const lines = chunk.toString().split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          if (typeof parsed.pct === "number") {
            state.currentClipPct = Math.max(state.currentClipPct, parsed.pct);
          }
          if (parsed.stage) {
            state.currentClipStage = parsed.stage;
          }
        } catch {}
      }
    });

    child.on("close", () => {
      state.activeChild = null;
      if (captionsTmpFile && fs.existsSync(captionsTmpFile)) {
        try { fs.unlinkSync(captionsTmpFile); } catch {}
      }
      const elapsedSec = Math.max(2, (Date.now() - state.currentClipStartTime) / 1000);
      if (!state.pausedFolders[job.folderKey] && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 50000) {
        const finalSize = fs.statSync(outputPath).size;
        state.completedClipUrls[job.id] = publicClipUrl;
        updateClipVideoUrl(job.id, publicClipUrl, finalSize).catch(() => {});
        state.completedDurations.push(elapsedSec);
        if (state.completedDurations.length > 10) state.completedDurations.shift();
        const sum = state.completedDurations.reduce((a, b) => a + b, 0);
        state.avgSecPerClip = Math.max(3, sum / state.completedDurations.length);
      }
      resolve();
    });

    child.on("error", () => {
      state.activeChild = null;
      if (captionsTmpFile && fs.existsSync(captionsTmpFile)) {
        try { fs.unlinkSync(captionsTmpFile); } catch {}
      }
      resolve();
    });
  });
}

async function processQueueLoop() {
  const state = getState();
  if (state.isRunning) return;
  state.isRunning = true;

  try {
    // 1 dedicated GPU worker prevents Intel QSV hardware session contention & stalls
    while (true) {
      const nextIdx = state.jobs.findIndex((j) => !state.pausedFolders[j.folderKey]);
      if (nextIdx === -1) break;

      const [job] = state.jobs.splice(nextIdx, 1);
      state.activeJob = job;
      state.activeFolderKey = job.folderKey;
      state.activeFolderTitle = job.folderTitle;

      // Retry once automatically if a transient network/stream hiccup prevented output creation
      for (let attempt = 1; attempt <= 2; attempt++) {
        await runSingleJob(job, state);
        if (state.completedClipUrls[job.id] || state.pausedFolders[job.folderKey]) break;
        if (attempt === 1) {
          state.currentClipPct = 10;
          state.currentClipStage = `Retrying: ${job.title}`;
        }
      }

      if (!state.pausedFolders[job.folderKey]) {
        state.completedInBatch++;
      }
      state.activeJob = null;
      state.currentClipPct = 0;
    }
  } finally {
    state.isRunning = false;
    state.activeJob = null;
    state.activeChild = null;
    state.activeFolderKey = null;
    state.currentClipPct = 0;
  }
}

export function enqueueBatchJobs(jobs: QueueClipJob[], folderKey: string, folderTitle: string) {
  const state = getState();
  state.pausedFolders[folderKey] = false;

  // Deduplicate against existing queued jobs
  const existingIds = new Set(state.jobs.map((j) => j.id));
  if (state.activeJob) existingIds.add(state.activeJob.id);

  const newJobs = jobs.filter((j) => !existingIds.has(j.id));
  if (newJobs.length > 0) {
    if (!state.isRunning) {
      state.completedInBatch = 0;
      state.totalInBatch = newJobs.length;
    } else {
      state.totalInBatch += newJobs.length;
    }
    state.jobs.push(...newJobs);
  }

  state.activeFolderKey = state.activeFolderKey || folderKey;
  state.activeFolderTitle = state.activeFolderTitle || folderTitle;

  // Fire-and-forget background worker (survives browser tab close/refresh!)
  void processQueueLoop();
  return getQueueStatus();
}

export function pauseFolderQueue(folderKey: string) {
  const state = getState();
  state.pausedFolders[folderKey] = true;
  if (state.activeJob && state.activeJob.folderKey === folderKey) {
    // Re-queue interrupted job at front so Resume picks it up cleanly
    state.jobs.unshift(state.activeJob);
    if (state.activeChild) {
      try { state.activeChild.kill("SIGKILL"); } catch {}
    }
  }
  return getQueueStatus();
}

export function resumeFolderQueue(folderKey: string) {
  const state = getState();
  state.pausedFolders[folderKey] = false;
  void processQueueLoop();
  return getQueueStatus();
}

export function getQueueStatus() {
  const state = getState();
  const pendingForActive = state.activeFolderKey
    ? state.jobs.filter((j) => j.folderKey === state.activeFolderKey).length
    : state.jobs.length;

  const total = Math.max(1, state.totalInBatch);
  const completed = state.completedInBatch;
  const activeFraction = state.activeJob ? state.currentClipPct / 100 : 0;
  const overallPct = state.isRunning
    ? Math.min(99, Math.max(2, Math.round(((completed + activeFraction) / total) * 100)))
    : state.jobs.length === 0 && completed > 0
    ? 100
    : 0;

  // Dynamic real-time ETA calculation based on actual elapsed time in current clip + remaining clips
  let etaSeconds = 0;
  if (state.isRunning) {
    const currentElapsed = state.currentClipStartTime
      ? (Date.now() - state.currentClipStartTime) / 1000
      : 0;
    const currentRemaining = Math.max(1, state.avgSecPerClip - currentElapsed);
    const remainingQueued = state.jobs.filter((j) => !state.pausedFolders[j.folderKey]).length;
    etaSeconds = Math.max(1, Math.round(currentRemaining + remainingQueued * state.avgSecPerClip));
  }

  return {
    isRunning: state.isRunning,
    activeFolderKey: state.activeFolderKey,
    activeFolderTitle: state.activeFolderTitle,
    activeClipId: state.activeJob?.id || null,
    activeClipTitle: state.activeJob?.title || "",
    currentClipPct: state.currentClipPct,
    currentClipStage: state.currentClipStage,
    overallPct,
    completedInBatch: completed,
    totalInBatch: state.totalInBatch,
    pendingCount: pendingForActive,
    etaSeconds,
    avgSecPerClip: Math.round(state.avgSecPerClip),
    completedClipUrls: state.completedClipUrls,
    pausedFolders: state.pausedFolders,
    queuedClipIds: state.jobs.map((j) => j.id),
  };
}
