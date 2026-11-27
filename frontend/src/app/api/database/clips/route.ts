import { NextResponse } from "next/server";
import { getAllStoredClips, deleteStoredClip, deleteStoredFolder } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const clips = await getAllStoredClips();
    return NextResponse.json({
      success: true,
      total: clips.length,
      clips,
    });
  } catch (err: any) {
    console.error("[API database/clips GET] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch clips from database." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const clipId = searchParams.get("id");
    const folderName = searchParams.get("folder");

    if (folderName) {
      const result = await deleteStoredFolder(folderName);
      return NextResponse.json({ success: true, folderName, ...result });
    }

    if (!clipId) {
      return NextResponse.json({ error: "Clip id or folder parameter is required." }, { status: 400 });
    }

    const deleted = await deleteStoredClip(clipId);
    return NextResponse.json({ success: true, deleted, clipId });
  } catch (err: any) {
    console.error("[API database/clips DELETE] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to delete clip." },
      { status: 500 }
    );
  }
}
