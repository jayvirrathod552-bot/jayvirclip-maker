import { NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";

export const dynamic = "force-dynamic";

interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

function detectLanguageFromText(text: string): { code: string; name: string } {
  if (/[\u0900-\u097F]/.test(text)) return { code: "hi", name: "Hindi (हिन्दी)" };
  if (/[\u0A80-\u0AFF]/.test(text)) return { code: "gu", name: "Gujarati (ગુજરાતી)" };
  if (/[\u0B80-\u0BFF]/.test(text)) return { code: "ta", name: "Tamil (தமிழ்)" };
  if (/[\u0C00-\u0C7F]/.test(text)) return { code: "te", name: "Telugu (తెలుగు)" };
  if (/[\u0980-\u09FF]/.test(text)) return { code: "bn", name: "Bengali (বাংলা)" };
  if (/[\u0A00-\u0A7F]/.test(text)) return { code: "pa", name: "Punjabi (ਪੰਜਾਬੀ)" };
  if (/[\u0600-\u06FF]/.test(text)) return { code: "ar", name: "Arabic (العربية)" };
  if (/[\u3040-\u30FF\u4E00-\u9FAF]/.test(text)) return { code: "ja", name: "Japanese/Chinese" };
  return { code: "en", name: "English" };
}

export async function POST(req: Request) {
  try {
    const { youtubeId, startSeconds = 0, endSeconds = 60, lang = "auto" } = await req.json();

    if (!youtubeId) {
      return NextResponse.json({ success: false, error: "youtubeId is required" }, { status: 400 });
    }

    let items: { text: string; duration: number; offset: number }[] = [];
    let resolvedLang = lang;

    // Try requested language first (unless auto/default)
    if (lang && lang !== "auto" && lang !== "default") {
      try {
        items = await YoutubeTranscript.fetchTranscript(youtubeId, { lang });
      } catch {
        // Fallback below
      }
    }

    // If auto or requested failed, try native default, then Hindi, then English
    if (items.length === 0) {
      for (const tryLang of [undefined, "hi", "en", "es", "gu", "mr", "ta"]) {
        try {
          items = tryLang
            ? await YoutubeTranscript.fetchTranscript(youtubeId, { lang: tryLang })
            : await YoutubeTranscript.fetchTranscript(youtubeId);
          if (items.length > 0) {
            if (tryLang) resolvedLang = tryLang;
            break;
          }
        } catch {
          // continue trying
        }
      }
    }

    if (items.length === 0) {
      return NextResponse.json({
        success: false,
        captions: [],
        detectedLang: "unknown",
        message: "Subtitles/Transcript not available for this video.",
      });
    }

    // Filter to clip time range
    const clipStart = Number(startSeconds) || 0;
    const clipEnd = Number(endSeconds) || clipStart + 60;

    const matching = items.filter((item) => {
      const s = item.offset / 1000;
      const e = (item.offset + item.duration) / 1000;
      return e >= clipStart && s <= clipEnd;
    });

    const captions: CaptionWord[] = [];
    let fullSampleText = "";

    for (let mIdx = 0; mIdx < matching.length; mIdx++) {
      const item = matching[mIdx];
      const nextItem = matching[mIdx + 1];
      const clean = item.text.replace(/\[.*?\]/g, "").replace(/\n/g, " ").trim();
      if (!clean) continue;
      fullSampleText += " " + clean;

      const words = clean.split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;

      // +0.28s voice-sync offset compensates for YouTube's pre-speech caption lead-in
      const trueLineStart = item.offset / 1000 - clipStart + 0.28;
      const rawLineDur = Math.max(0.4, item.duration / 1000);
      const gapToNext = nextItem ? Math.max(0.3, (nextItem.offset - item.offset) / 1000) : rawLineDur;
      const lineDur = Math.min(rawLineDur, gapToNext);
      const wordDur = lineDur / words.length;

      words.forEach((w, idx) => {
        const rawStart = trueLineStart + idx * wordDur;
        const rawEnd = rawStart + wordDur;
        if (rawEnd <= 0.05) return; // spoken before clipStart
        const wStart = Math.max(0, parseFloat(rawStart.toFixed(2)));
        const wEnd = parseFloat(Math.max(wStart + 0.08, rawEnd).toFixed(2));
        captions.push({ word: w, start: wStart, end: wEnd });
      });
    }

    const detected = detectLanguageFromText(fullSampleText);

    return NextResponse.json({
      success: true,
      captions,
      detectedLang: resolvedLang !== "auto" && resolvedLang !== "default" ? resolvedLang : detected.code,
      detectedLangName: detected.name,
      totalWords: captions.length,
    });
  } catch (err: any) {
    console.error("[API subtitles] Error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch subtitles", captions: [] },
      { status: 500 }
    );
  }
}
