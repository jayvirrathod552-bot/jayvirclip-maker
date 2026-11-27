export interface ShortsEditPlanClipInput {
  id: string;
  title: string;
  hook: string;
  hookQuote?: string;
  climaxQuote?: string;
  explanation?: string;
  durationSeconds: number;
  startTime: string;
  endTime: string;
  videoTitle?: string;
  captions?: { word: string; start: number; end: number }[];
}

export interface TimelineBeat {
  timeRange: string;
  type: "Hook" | "Zoom-In" | "Zoom-Out" | "SFX" | "Transition" | "Commentary" | "Ending";
  instruction: string;
}

export interface ViralShortsEditPlan {
  format: string;
  resolution: string;
  language: string;
  targetAudience: string;
  recommendedDuration: string;
  powerfulHook: string;
  openingCaption: string;
  originalCommentary: string;
  fastPacedSuggestions: string[];
  zoomMoments: { timestamp: string; action: string; reason: string }[];
  animatedSubtitlesPlan: {
    style: string;
    colors: string;
    placement: string;
    hinglishTip: string;
  };
  bgmSuggestions: {
    vibe: string;
    bpm: string;
    volumeDucking: string;
    tracks: string[];
  };
  soundEffects: { timestamp: string; sfx: string; purpose: string }[];
  smoothTransitions: string[];
  satisfyingEnding: string;
  commentQuestion: string;
  timelineBeats: TimelineBeat[];
}

export function generateViralShortsEditPlan(clip: ShortsEditPlanClipInput): ViralShortsEditPlan {
  const dur = Math.min(40, Math.max(30, clip.durationSeconds || 35));
  const topicText = (clip.hookQuote || clip.hook || clip.title || "").replace(/\[Part \d+\/\d+\]\s*/i, "").trim();
  const shortTopic = topicText.length > 55 ? topicText.substring(0, 55) + "..." : topicText;
  const climaxText = (clip.climaxQuote || clip.explanation || shortTopic).trim();

  const t1 = "00:00 - 00:02";
  const tZoom1 = "00:02 - 00:06";
  const tMid = `00:${Math.round(dur * 0.35).toString().padStart(2, "0")}`;
  const tClimax = `00:${Math.round(dur * 0.65).toString().padStart(2, "0")}`;
  const tEnd = `00:${Math.max(25, dur - 5).toString().padStart(2, "0")} - 00:${dur.toString().padStart(2, "0")}`;

  const powerfulHook = `"Ruko! 99% log is ek cheez ko miss kar dete hain — dekho aage kya hua!" (Overlay on ${shortTopic})`;
  const openingCaption = `🚨 WAIT FOR IT: "${shortTopic}" 😱`;
  const originalCommentary =
    `Creator Commentary (Original Analysis): "Yahan par asli game tab palta jab ${shortTopic.toLowerCase()} — dhyaan se dekho is step ki timing aur strategy, kyunki yahi chhoti detail poora result badal deti hai."`;

  return {
    format: "9:16 Vertical (YouTube Shorts / Reels)",
    resolution: "1080x1920 (Full HD 30/60 FPS)",
    language: "Hinglish (Hindi + English Mix)",
    targetAudience: "Indian YouTube Viewers (High-Retention Mobile Audience)",
    recommendedDuration: `${dur} seconds (Sweet spot: 30–40s)`,
    powerfulHook,
    openingCaption,
    originalCommentary,
    fastPacedSuggestions: [
      "00:00 - 00:02: Bina kisi intro ya 'Hello Guys' ke seedha action/reaction frame se start karo + bold hook voiceover.",
      "Har 2.5 se 3.5 seconds me ek visual change rakho (jump cut, B-roll pop-up, ya subtle scale punch) taaki viewer scroll na kare.",
      "Saari dead pauses (0.3s+ silence) trim karke audio ko tight aur punchy banao.",
      `${tMid} par screen ke upar ek quick reaction emoji ya arrow highlight dikhao main point par focus laane ke liye.`,
    ],
    zoomMoments: [
      {
        timestamp: tZoom1,
        action: "Punch Zoom-In (100% → 120%)",
        reason: "Opening hook ke baad speaker ke face/main subject par focus lock karne ke liye.",
      },
      {
        timestamp: tMid,
        action: "Smooth Zoom-Out (120% → 100%)",
        reason: "Context aur poora scene wapas dikhane ke liye taaki monotony break ho.",
      },
      {
        timestamp: tClimax,
        action: "Fast Snap Zoom-In (100% → 128% in 0.2s)",
        reason: `Climax moment ("${climaxText.substring(0, 40)}...") par dramatic impact create karne ke liye.`,
      },
    ],
    animatedSubtitlesPlan: {
      style: "OpusClip Word-by-Word Pop Animation (3–4 words per line, Scale 100% → 110% on active word)",
      colors: "Default words: Crisp White (#FFFFFF) | Active/Power words: Golden Yellow (#FFD700) + Thick Black Stroke",
      placement: "Lower-middle safe zone (18%–24% above bottom edge, taaki Shorts UI buttons ke peeche na chhupe)",
      hinglishTip: "English buzzwords (e.g., SECRET, REALITY, MISTAKE, WAIT) ko CAPS + Yellow me highlight rakho.",
    },
    bgmSuggestions: {
      vibe: "High-Retention Storytelling / Subtle Suspense Lo-Fi Trap Beat",
      bpm: "95 – 115 BPM (Energetic without overpowering voice)",
      volumeDucking: "Voice: 0 dB (100%) | Background Music: -18 dB se -22 dB (15%–20% volume)",
      tracks: [
        "1. Suspense Storytelling Dark Lo-Fi Beat (No Copyright)",
        "2. Trending Indian Creators Cinematic Riser + Trap Groove",
        "3. Clean Upbeat Tech/Commentary Instrumental Beat",
      ],
    },
    soundEffects: [
      { timestamp: "00:00", sfx: "⚡ Heavy Whoosh + Sub-Bass Hit", purpose: "Scroll rokne aur attention grab karne ke liye." },
      { timestamp: "00:02", sfx: "💬 Crisp Pop / Typewriter Tick", purpose: "Opening caption aur hook text ke entry par." },
      { timestamp: tMid, sfx: "✨ Subtle Riser / Ding", purpose: "Original commentary aur key insight highlight karne ke liye." },
      { timestamp: tClimax, sfx: "💥 Dramatic Impact / Vine Boom (Soft)", purpose: "Turning point / climax reveal par punch dene ke liye." },
    ],
    smoothTransitions: [
      "00:02: Fast Whip-Pan + Whoosh SFX se hook frame ko main clip se jodo.",
      `${tMid}: J-Cut audio bridge use karo (agle scene ki awaaz 0.4s pehle start karo) taaki cut bilkul natural lage.`,
      `${tClimax}: 3-frame White Flash / Speed-Ramp zoom transition climax par.`,
    ],
    satisfyingEnding:
      `(${tEnd}) Payoff line: "Aur yahi ek cheez hai jo 99% log aakhri moment par samajh paate hain — isliye detail kabhi miss mat karna!" + Clean 0.5s music fade-out.`,
    commentQuestion:
      `"Aapke hisaab se yahan asli galti kiski thi — ya aap is situation me kya karte? 👇 Comments me apna honest opinion zaroor batana!"`,
    timelineBeats: [
      { timeRange: t1, type: "Hook", instruction: powerfulHook },
      { timeRange: tZoom1, type: "Zoom-In", instruction: "120% punch-in + Opening caption pop + Whoosh SFX" },
      { timeRange: tMid, type: "Commentary", instruction: originalCommentary },
      { timeRange: tClimax, type: "SFX", instruction: "Snap Zoom-In (128%) + Impact SFX + Climax highlight" },
      { timeRange: tEnd, type: "Ending", instruction: "Satisfying payoff + Comment-generating Hinglish question" },
    ],
  };
}

export function formatEditPlanAsText(clipTitle: string, plan: ViralShortsEditPlan): string {
  return [
    `🎬 VIRAL YOUTUBE SHORTS EDITING PLAN`,
    `Clip: ${clipTitle}`,
    `Format: ${plan.format} | Resolution: ${plan.resolution} | Language: ${plan.language} | Duration: ${plan.recommendedDuration}`,
    ``,
    `1. POWERFUL HOOK (First 1-2s):`,
    `   ${plan.powerfulHook}`,
    ``,
    `2. STRONG OPENING CAPTION:`,
    `   ${plan.openingCaption}`,
    ``,
    `3. ORIGINAL COMMENTARY / ANALYSIS (Value Add):`,
    `   ${plan.originalCommentary}`,
    ``,
    `4. FAST-PACED EDITING SUGGESTIONS:`,
    ...plan.fastPacedSuggestions.map((s) => `   • ${s}`),
    ``,
    `5. ZOOM-IN & ZOOM-OUT MOMENTS:`,
    ...plan.zoomMoments.map((z) => `   • [${z.timestamp}] ${z.action} — ${z.reason}`),
    ``,
    `6. ANIMATED SUBTITLES:`,
    `   • Style: ${plan.animatedSubtitlesPlan.style}`,
    `   • Colors: ${plan.animatedSubtitlesPlan.colors}`,
    `   • Placement: ${plan.animatedSubtitlesPlan.placement}`,
    `   • Hinglish Tip: ${plan.animatedSubtitlesPlan.hinglishTip}`,
    ``,
    `7. BACKGROUND MUSIC SUGGESTIONS:`,
    `   • Vibe: ${plan.bgmSuggestions.vibe} (${plan.bgmSuggestions.bpm})`,
    `   • Mixing: ${plan.bgmSuggestions.volumeDucking}`,
    ...plan.bgmSuggestions.tracks.map((t) => `   • ${t}`),
    ``,
    `8. SOUND EFFECTS (SFX):`,
    ...plan.soundEffects.map((s) => `   • [${s.timestamp}] ${s.sfx} — ${s.purpose}`),
    ``,
    `9. SMOOTH TRANSITIONS:`,
    ...plan.smoothTransitions.map((t) => `   • ${t}`),
    ``,
    `10. SATISFYING ENDING:`,
    `   ${plan.satisfyingEnding}`,
    ``,
    `11. COMMENT-GENERATING QUESTION:`,
    `   ${plan.commentQuestion}`,
  ].join("\n");
}
