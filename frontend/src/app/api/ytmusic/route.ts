import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);

export async function POST(req: Request) {
  try {
    const { action = "trending", query = "" } = await req.json().catch(() => ({}));

    let scriptPath = path.resolve(process.cwd(), "backend", "music.py");
    if (!fs.existsSync(scriptPath)) {
      scriptPath = path.resolve(process.cwd(), "..", "backend", "music.py");
    }

    if (!fs.existsSync(scriptPath)) {
      return NextResponse.json({ error: "music.py not found" }, { status: 500 });
    }

    const args = action === "search" ? [scriptPath, "search", query || "trending viral"] : [scriptPath, "trending"];

    const { stdout } = await execFileAsync("python", args, { timeout: 12000 });
    const data = JSON.parse(stdout.trim());
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("[API ytmusic] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to search YT Music." },
      { status: 500 }
    );
  }
}
