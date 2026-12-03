import fs from "fs";
import path from "path";

export interface StoredClip {
  id: string;
  videoId?: string;
  videoTitle: string;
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
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  aspectRatio: "9:16";
  youtubeId?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  fileSize?: number;
  captions?: { word: string; start: number; end: number }[];
  folderName?: string;
  status: "generated" | "rendered" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface StoredVideo {
  id: string;
  title: string;
  authorName?: string;
  youtubeId?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  folderName?: string;
  clipsCount: number;
  createdAt: string;
}

interface DatabaseSchema {
  videos: StoredVideo[];
  clips: StoredClip[];
  version: number;
  lastUpdated: string;
}

function getDatabasePath(): string {
  let baseDir = process.cwd();
  // Ensure we locate the data directory
  const dataDir = path.resolve(baseDir, "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "database.json");
}

function readDatabase(): DatabaseSchema {
  const dbPath = getDatabasePath();
  if (!fs.existsSync(dbPath)) {
    const initialDb: DatabaseSchema = {
      videos: [],
      clips: [],
      version: 1,
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(dbPath, JSON.stringify(initialDb, null, 2), "utf-8");
    return initialDb;
  }

  try {
    const raw = fs.readFileSync(dbPath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[Database] Error reading database.json, resetting to empty:", err);
    const initialDb: DatabaseSchema = {
      videos: [],
      clips: [],
      version: 1,
      lastUpdated: new Date().toISOString(),
    };
    return initialDb;
  }
}

function writeDatabase(db: DatabaseSchema): void {
  const dbPath = getDatabasePath();
  db.lastUpdated = new Date().toISOString();
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
}

/**
 * Save newly analyzed video and its generated clips into persistent database.
 */
export async function saveGeneratedClips(data: {
  video: {
    id?: string;
    title: string;
    authorName?: string;
    youtubeId?: string;
    videoUrl?: string;
    thumbnailUrl?: string;
    durationSeconds?: number;
    folderName?: string;
  };
  clips: Array<{
    id: string;
    title: string;
    hook: string;
    viralScore: number;
    hookScore?: number;
    flowScore?: number;
    trendScore?: number;
    explanation: string;
    socialCaption?: string;
    hashtags?: string[];
    audioLanguage?: string;
    audioLanguageName?: string;
    startTime: string;
    endTime: string;
    startSeconds: number;
    endSeconds: number;
    durationSeconds: number;
    aspectRatio: "9:16";
    youtubeId?: string;
    thumbnailUrl?: string;
    videoUrl?: string;
    folderName?: string;
    videoTitle?: string;
    captions?: { word: string; start: number; end: number }[];
  }>;
}): Promise<{ videoId: string; clipsSaved: number }> {
  const db = readDatabase();
  const now = new Date().toISOString();

  const videoId = data.video.id || `vid_${data.video.youtubeId || Date.now()}`;

  // 1. Insert or update video record
  const folderName = (data.video as any).folderName || (data.video.youtubeId ? `video_${data.video.youtubeId}` : `video_${Date.now()}`);

  const existingVideoIdx = db.videos.findIndex((v) => v.id === videoId || (v.youtubeId && v.youtubeId === data.video.youtubeId));
  const videoRecord: StoredVideo = {
    id: videoId,
    title: data.video.title,
    authorName: data.video.authorName,
    youtubeId: data.video.youtubeId,
    videoUrl: data.video.videoUrl,
    thumbnailUrl: data.video.thumbnailUrl,
    durationSeconds: data.video.durationSeconds,
    folderName,
    clipsCount: data.clips.length,
    createdAt: existingVideoIdx >= 0 ? db.videos[existingVideoIdx].createdAt : now,
  };

  if (existingVideoIdx >= 0) {
    db.videos[existingVideoIdx] = videoRecord;
  } else {
    db.videos.unshift(videoRecord);
  }

  // 2. Insert or update clips records (Strict non-duplication by ID and video time interval)
  let savedCount = 0;
  for (const c of data.clips) {
    const existingClipIdx = db.clips.findIndex((clip) => 
      clip.id === c.id ||
      (clip.videoId === videoId && Math.abs(clip.startSeconds - c.startSeconds) <= 2 && Math.abs(clip.endSeconds - c.endSeconds) <= 2) ||
      (clip.youtubeId && c.youtubeId && clip.youtubeId === c.youtubeId && Math.abs(clip.startSeconds - c.startSeconds) <= 2 && Math.abs(clip.endSeconds - c.endSeconds) <= 2)
    );

    const clipRecord: StoredClip = {
      id: existingClipIdx >= 0 ? db.clips[existingClipIdx].id : c.id,
      videoId,
      videoTitle: data.video.title,
      title: c.title,
      hook: c.hook,
      viralScore: c.viralScore,
      hookScore: c.hookScore,
      flowScore: c.flowScore,
      trendScore: c.trendScore,
      explanation: c.explanation,
      socialCaption: c.socialCaption,
      hashtags: c.hashtags,
      audioLanguage: c.audioLanguage,
      audioLanguageName: c.audioLanguageName,
      startTime: c.startTime,
      endTime: c.endTime,
      startSeconds: c.startSeconds,
      endSeconds: c.endSeconds,
      durationSeconds: c.durationSeconds,
      aspectRatio: c.aspectRatio,
      youtubeId: c.youtubeId || data.video.youtubeId,
      thumbnailUrl: c.thumbnailUrl || data.video.thumbnailUrl,
      videoUrl: c.videoUrl || (existingClipIdx >= 0 ? db.clips[existingClipIdx].videoUrl : undefined),
      fileSize: existingClipIdx >= 0 ? db.clips[existingClipIdx].fileSize : undefined,
      folderName: (c as any).folderName || folderName,
      captions: c.captions,
      status: (c.videoUrl || (existingClipIdx >= 0 && db.clips[existingClipIdx].videoUrl)) ? "completed" : "generated",
      createdAt: existingClipIdx >= 0 ? db.clips[existingClipIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingClipIdx >= 0) {
      db.clips[existingClipIdx] = clipRecord;
    } else {
      db.clips.unshift(clipRecord);
    }
    savedCount++;
  }

  writeDatabase(db);
  console.log(`[Database] Successfully stored video "${videoRecord.title}" and ${savedCount} clips.`);
  return { videoId, clipsSaved: savedCount };
}

/**
 * Update a clip's cut MP4 URL and file size when FFmpeg finishes rendering.
 */
export async function updateClipVideoUrl(clipId: string, videoUrl: string, fileSize?: number): Promise<boolean> {
  const db = readDatabase();
  const idx = db.clips.findIndex((c) => c.id === clipId || c.id.includes(clipId) || clipId.includes(c.id));

  if (idx >= 0) {
    db.clips[idx].videoUrl = videoUrl;
    db.clips[idx].status = "completed";
    if (fileSize) db.clips[idx].fileSize = fileSize;
    db.clips[idx].updatedAt = new Date().toISOString();
    writeDatabase(db);
    console.log(`[Database] Updated clip ${clipId} with videoUrl: ${videoUrl}`);
    return true;
  } else {
    // If clip wasn't already in DB, create record
    const newClip: StoredClip = {
      id: clipId,
      videoTitle: "Viral Video Short",
      title: `Viral Clip ${clipId}`,
      hook: "High viral retention moment",
      viralScore: 92,
      explanation: "Rendered and saved directly to database.",
      startTime: "00:00",
      endTime: "00:30",
      startSeconds: 0,
      endSeconds: 30,
      durationSeconds: 30,
      aspectRatio: "9:16",
      videoUrl,
      fileSize,
      status: "completed",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.clips.unshift(newClip);
    writeDatabase(db);
    return true;
  }
}

/**
 * Retrieve all stored clips from database, sorted by latest first.
 */
export async function getAllStoredClips(): Promise<StoredClip[]> {
  const db = readDatabase();
  const seen = new Set<string>();
  const uniqueClips: StoredClip[] = [];
  let hadDuplicates = false;

  for (const clip of db.clips) {
    const key = `${clip.youtubeId || clip.videoId || clip.videoTitle || 'vid'}_${clip.startSeconds}_${clip.endSeconds}`;
    if (!seen.has(key) && !seen.has(clip.id)) {
      seen.add(key);
      seen.add(clip.id);

      // Verify that if videoUrl is set, the MP4 file actually exists on disk and is > 50KB
      let verifiedUrl = clip.videoUrl;
      if (verifiedUrl && typeof verifiedUrl === "string" && verifiedUrl.startsWith("/clips/")) {
        const rel = verifiedUrl.replace(/^\//, "");
        const p1 = path.resolve(process.cwd(), "public", rel);
        const p2 = path.resolve(process.cwd(), "frontend", "public", rel);
        const p3 = path.resolve(process.cwd(), "..", "public", rel);
        const valid = (fs.existsSync(p1) && fs.statSync(p1).size > 50000) ||
                      (fs.existsSync(p2) && fs.statSync(p2).size > 50000) ||
                      (fs.existsSync(p3) && fs.statSync(p3).size > 50000);
        if (!valid) {
          verifiedUrl = undefined;
        }
      }

      uniqueClips.push({
        ...clip,
        videoUrl: verifiedUrl,
        status: verifiedUrl ? "completed" : "generated"
      });
    } else {
      hadDuplicates = true;
    }
  }

  if (hadDuplicates) {
    db.clips = uniqueClips;
    writeDatabase(db);
    console.log(`[Database] Auto-pruned duplicate clips from database.json. Clean total: ${uniqueClips.length}`);
  }

  return uniqueClips;
}

/**
 * Delete a clip from the database and its rendered MP4 files from disk.
 */
export async function deleteStoredClip(clipId: string): Promise<boolean> {
  const db = readDatabase();
  const target = db.clips.find((c) => c.id === clipId);
  const initialLen = db.clips.length;
  db.clips = db.clips.filter((c) => c.id !== clipId);
  if (db.clips.length === initialLen) return false;

  writeDatabase(db);

  // Also remove rendered MP4 files (both normal and _sub_ variants) from disk
  try {
    const safeId = clipId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const folder = target?.folderName
      ? target.folderName.replace(/[\\/:\*\?"<>\|]/g, "_")
      : null;

    const clipDirs = folder
      ? [
          path.resolve(process.cwd(), "public", "clips", folder),
          path.resolve(process.cwd(), "frontend", "public", "clips", folder),
        ]
      : [
          path.resolve(process.cwd(), "public", "clips"),
          path.resolve(process.cwd(), "frontend", "public", "clips"),
        ];

    for (const dir of clipDirs) {
      if (!fs.existsSync(dir)) continue;
      for (const fname of fs.readdirSync(dir)) {
        if (fname.startsWith(safeId + "_") && fname.endsWith(".mp4")) {
          try {
            fs.unlinkSync(path.join(dir, fname));
          } catch {}
        }
      }
      if (folder && fs.readdirSync(dir).length === 0) {
        try {
          fs.rmdirSync(dir);
        } catch {}
      }
    }
  } catch (err) {
    console.warn(`[Database] Could not remove clip MP4 from disk (${clipId}):`, err);
  }

  return true;
}

/**
 * Delete an entire folder's clips & video record from the database and disk.
 */
export async function deleteStoredFolder(folderName: string): Promise<{ deletedClips: number; diskRemoved: boolean }> {
  const db = readDatabase();
  const removedYoutubeIds = new Set(
    db.clips.filter((c) => c.folderName === folderName && c.youtubeId).map((c) => c.youtubeId as string)
  );
  for (const v of db.videos) {
    if (v.folderName === folderName && v.youtubeId) removedYoutubeIds.add(v.youtubeId);
  }

  const initialLen = db.clips.length;
  db.clips = db.clips.filter((c) => c.folderName !== folderName);
  db.videos = db.videos.filter((v) => v.folderName !== folderName);
  const deletedClips = initialLen - db.clips.length;
  writeDatabase(db);

  let diskRemoved = false;
  try {
    const cleanFolder = folderName.replace(/[\\/:\*\?"<>\|]/g, "_");
    const candidates = [
      path.resolve(process.cwd(), "public", "clips", cleanFolder),
      path.resolve(process.cwd(), "frontend", "public", "clips", cleanFolder),
      path.resolve(process.cwd(), "..", "public", "clips", cleanFolder),
    ];
    for (const dir of candidates) {
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
        diskRemoved = true;
      }
    }

    // Remove unused source cache videos for deleted youtubeIds
    const stillUsedYtIds = new Set([
      ...db.clips.map((c) => c.youtubeId).filter(Boolean),
      ...db.videos.map((v) => v.youtubeId).filter(Boolean),
    ]);
    const cacheDirs = [
      path.resolve(process.cwd(), "public", "cache_videos"),
      path.resolve(process.cwd(), "..", "public", "cache_videos"),
    ];
    for (const yid of removedYoutubeIds) {
      if (stillUsedYtIds.has(yid)) continue;
      for (const cdir of cacheDirs) {
        if (!fs.existsSync(cdir)) continue;
        for (const f of fs.readdirSync(cdir)) {
          if (f.startsWith(`${yid}_`)) {
            try {
              fs.unlinkSync(path.join(cdir, f));
            } catch {}
          }
        }
      }
    }
  } catch (err) {
    console.warn(`[Database] Could not remove folder from disk (${folderName}):`, err);
  }

  return { deletedClips, diskRemoved };
}
