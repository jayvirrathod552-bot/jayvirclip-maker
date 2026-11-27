import { NextResponse } from "next/server";
import {
  enqueueBatchJobs,
  getQueueStatus,
  pauseFolderQueue,
  resumeFolderQueue,
  QueueClipJob,
} from "@/lib/batchQueue";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ success: true, ...getQueueStatus() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action = "start", folderKey, folderTitle = "Video Clips", clips = [] } = body;

    if (action === "pause" && folderKey) {
      return NextResponse.json({ success: true, ...pauseFolderQueue(folderKey) });
    }

    if (action === "resume" && folderKey) {
      // If clips are also passed on resume, enqueue any missing pending ones
      if (Array.isArray(clips) && clips.length > 0) {
        const jobs: QueueClipJob[] = clips
          .filter((c: any) => !c.videoUrl && (c.youtubeId || c.sourceVideoUrl || c.videoUrl || body.fallbackVideoUrl))
          .map((c: any) => ({
            id: c.id,
            title: c.title || "Viral Clip",
            videoUrl: c.youtubeId ? `https://www.youtube.com/watch?v=${c.youtubeId}` : (c.sourceVideoUrl || body.fallbackVideoUrl || c.videoUrl),
            startSeconds: c.startSeconds || 0,
            endSeconds: c.endSeconds || (c.startSeconds || 0) + 30,
            fitMode: body.fitMode || "smart_fit",
            audioLanguage: c.audioLanguage || body.audioLanguage || "default",
            quality: body.quality || "1080p",
            folderName: c.folderName || folderKey,
            folderKey,
            folderTitle,
            captions: Array.isArray(c.captions) ? c.captions : [],
          }));
        enqueueBatchJobs(jobs, folderKey, folderTitle);
      }
      return NextResponse.json({ success: true, ...resumeFolderQueue(folderKey) });
    }

    // Default: start background batch queue
    if (!Array.isArray(clips) || clips.length === 0) {
      return NextResponse.json({ success: true, ...getQueueStatus() });
    }

    const jobs: QueueClipJob[] = clips
      .filter((c: any) => !c.videoUrl && (c.youtubeId || c.sourceVideoUrl || body.fallbackVideoUrl))
      .map((c: any) => ({
        id: c.id,
        title: c.title || "Viral Clip",
        videoUrl: c.youtubeId ? `https://www.youtube.com/watch?v=${c.youtubeId}` : (c.sourceVideoUrl || body.fallbackVideoUrl),
        startSeconds: c.startSeconds || 0,
        endSeconds: c.endSeconds || (c.startSeconds || 0) + 30,
        fitMode: body.fitMode || "smart_fit",
        audioLanguage: c.audioLanguage || body.audioLanguage || "default",
        quality: body.quality || "1080p",
        folderName: c.folderName || folderKey || "all_clips",
        folderKey: folderKey || c.folderName || "all_clips",
        folderTitle,
        captions: Array.isArray(c.captions) ? c.captions : [],
      }));

    const status = enqueueBatchJobs(jobs, folderKey || "all_clips", folderTitle);
    return NextResponse.json({ success: true, queued: jobs.length, ...status });
  } catch (err: any) {
    console.error("[API batch-cut] Error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
