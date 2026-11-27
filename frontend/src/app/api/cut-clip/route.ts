import { NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import os from "os";
import { updateClipVideoUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { 
      videoUrl, 
      startSeconds, 
      endSeconds, 
      clipId, 
      fitMode = "smart_fit", 
      audioLanguage = "default",
      quality = "1080p",
      forceReCut = false,
      folderName,
      captions = [],
      burnSubtitles = false
    } = await req.json();

    if (!videoUrl || startSeconds === undefined || endSeconds === undefined) {
      return NextResponse.json(
        { error: "videoUrl, startSeconds, and endSeconds are required." },
        { status: 400 }
      );
    }

    const safeClipId = clipId || `clip_${Date.now()}`;
    const wantsSubBurn = Boolean(burnSubtitles && Array.isArray(captions) && captions.length > 0);
    const filename = wantsSubBurn
      ? `${safeClipId}_${quality}_sub_9_16.mp4`
      : `${safeClipId}_9_16.mp4`;

    // Determine dedicated per-video folder name
    let cleanFolder = (folderName || "").trim().replace(/[\\/:\*\?"<>\|]/g, "_").replace(/\s+/g, "_");
    if (!cleanFolder) {
      const ytMatch = videoUrl.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch && ytMatch[1]) {
        cleanFolder = `Video_${ytMatch[1]}`;
      } else {
        cleanFolder = "all_clips";
      }
    }

    // Ensure public/clips/<cleanFolder> directory exists
    let baseClipsDir = path.resolve(process.cwd(), "public", "clips");
    if (!fs.existsSync(path.resolve(process.cwd(), "public"))) {
      baseClipsDir = path.resolve(process.cwd(), "frontend", "public", "clips");
    }
    const publicClipsDir = path.join(baseClipsDir, cleanFolder);
    fs.mkdirSync(publicClipsDir, { recursive: true });

    const outputPath = path.join(publicClipsDir, filename);
    const publicClipUrl = `/clips/${cleanFolder}/${filename}`;

    // If file already exists in folder, is non-empty, and forceReCut is false, return it immediately with 100%
    if (!forceReCut && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 100000) {
      const finalSize = fs.statSync(outputPath).size;
      updateClipVideoUrl(safeClipId, publicClipUrl, finalSize).catch(() => {});

      const cachedResponse = JSON.stringify({
        pct: 100,
        stage: "Loaded from cache!",
        success: true,
        clipUrl: publicClipUrl,
        folderName: cleanFolder,
        fileSize: finalSize,
        cached: true,
      }) + "\n";

      return new Response(cachedResponse, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    }

    // Locate backend/cutter.py
    let cutterScript = path.resolve(process.cwd(), "backend", "cutter.py");
    if (!fs.existsSync(cutterScript)) {
      cutterScript = path.resolve(process.cwd(), "..", "backend", "cutter.py");
    }

    // Resolve relative local file paths if provided
    let resolvedVideoInput = videoUrl;
    if (!videoUrl.startsWith("http://") && !videoUrl.startsWith("https://")) {
      if (videoUrl.startsWith("/")) {
        const p1 = path.resolve(process.cwd(), "public", videoUrl.replace(/^\//, ""));
        const p2 = path.resolve(process.cwd(), "frontend", "public", videoUrl.replace(/^\//, ""));
        const p3 = path.resolve(process.cwd(), "..", "public", videoUrl.replace(/^\//, ""));
        if (fs.existsSync(p1)) resolvedVideoInput = p1;
        else if (fs.existsSync(p2)) resolvedVideoInput = p2;
        else if (fs.existsSync(p3)) resolvedVideoInput = p3;
      }
    }

    console.log(`[API cut-clip] Launching fast cutter for [${startSeconds}s - ${endSeconds}s]...`);

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      start(controller) {
        let isClosed = false;

        const safeEnqueue = (data: Uint8Array) => {
          if (!isClosed) {
            try {
              controller.enqueue(data);
            } catch {
              isClosed = true;
            }
          }
        };

        const safeClose = () => {
          if (!isClosed) {
            isClosed = true;
            try {
              controller.close();
            } catch {}
          }
        };

        safeEnqueue(
          encoder.encode(JSON.stringify({ pct: 10, stage: "Starting video slicer..." }) + "\n")
        );

        let captionsTmpFile = "";
        if (wantsSubBurn) {
          try {
            captionsTmpFile = path.join(os.tmpdir(), `subs_${safeClipId}_${Date.now()}.json`);
            fs.writeFileSync(captionsTmpFile, JSON.stringify(captions), "utf-8");
          } catch {
            captionsTmpFile = "";
          }
        }

        const child = spawn("python", [
          cutterScript,
          resolvedVideoInput,
          startSeconds.toString(),
          endSeconds.toString(),
          outputPath,
          fitMode,
          audioLanguage || "default",
          quality || "1080p",
          captionsTmpFile,
        ]);

        let hasSuccess = false;

        child.stdout.on("data", (chunk: Buffer) => {
          const str = chunk.toString();
          const lines = str.split("\n");
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const parsed = JSON.parse(trimmed);
              if (parsed.success) hasSuccess = true;
              safeEnqueue(encoder.encode(trimmed + "\n"));
            } catch {
              // Not JSON, pass as status message if relevant
            }
          }
        });

        child.stderr.on("data", (errChunk: Buffer) => {
          const errStr = errChunk.toString();
          console.log("[Cutter Stderr]", errStr.substring(0, 150));
        });

        child.on("close", (code) => {
          if (captionsTmpFile && fs.existsSync(captionsTmpFile)) {
            try { fs.unlinkSync(captionsTmpFile); } catch {}
          }
          if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 10000) {
            const finalSize = fs.statSync(outputPath).size;
            updateClipVideoUrl(safeClipId, publicClipUrl, finalSize).catch(() => {});
            safeEnqueue(
              encoder.encode(
                JSON.stringify({
                  pct: 100,
                  stage: "Done! Video ready",
                  success: true,
                  clipUrl: publicClipUrl,
                  folderName: cleanFolder,
                  fileSize: finalSize,
                }) + "\n"
              )
            );
          } else if (!hasSuccess) {
            safeEnqueue(
              encoder.encode(
                JSON.stringify({
                  pct: 0,
                  stage: "Error",
                  success: false,
                  error: "Failed to cut video segment.",
                }) + "\n"
              )
            );
          }
          safeClose();
        });

        child.on("error", (spawnErr) => {
          console.error("[Cutter Spawn Error]", spawnErr);
          safeEnqueue(
            encoder.encode(
              JSON.stringify({
                pct: 0,
                stage: "Error",
                success: false,
                error: spawnErr.message,
              }) + "\n"
            )
          );
          safeClose();
        });
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (err: any) {
    console.error("[API cut-clip] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to cut clip." },
      { status: 500 }
    );
  }
}
