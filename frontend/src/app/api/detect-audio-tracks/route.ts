import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { videoUrl } = await req.json();

    if (!videoUrl) {
      return NextResponse.json({ error: "videoUrl is required." }, { status: 400 });
    }

    let scriptPath = path.resolve(process.cwd(), "backend", "get_audio_tracks.py");
    if (!fs.existsSync(scriptPath)) {
      scriptPath = path.resolve(process.cwd(), "..", "backend", "get_audio_tracks.py");
    }

    if (!fs.existsSync(scriptPath)) {
      return NextResponse.json(
        { success: false, error: "get_audio_tracks script not found", tracks: [] },
        { status: 500 }
      );
    }

    const { stdout } = await execFileAsync("python", [scriptPath, videoUrl.trim()], {
      timeout: 20000,
    });

    const lines = stdout.trim().split("\n");
    const jsonLine = lines[lines.length - 1]; // Last line is json
    const data = JSON.parse(jsonLine);

    return NextResponse.json(data);
  } catch (err: any) {
    console.error("[API detect-audio-tracks] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Failed to detect audio tracks.",
        hasMultiAudio: false,
        tracks: [],
      },
      { status: 200 }
    );
  }
}
