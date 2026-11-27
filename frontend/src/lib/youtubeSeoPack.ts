export interface SeoClipInput {
  id: string;
  title: string;
  hook: string;
  hookQuote?: string;
  climaxQuote?: string;
  videoTitle?: string;
  startTime: string;
  endTime: string;
}

export interface YouTubeSeoPack {
  titles: string[];
  descriptions: string[];
  hashtags: string[];
  seoKeywords: string[];
  pinnedComment: string;
  callToAction: string;
}

export function generateYouTubeSeoPack(clip: SeoClipInput): YouTubeSeoPack {
  const rawTopic = (clip.videoTitle || clip.title || "Insane Challenge")
    .replace(/\[Part \d+\/\d+\]\s*/i, "")
    .replace(/[🔥🤯⚡🚀🎯💡💸⚠️🏆✂️]/g, "")
    .trim();

  const shortTopic = rawTopic.length > 42 ? rawTopic.substring(0, 42).trim() : rawTopic;
  const hookSnippet = (clip.hookQuote || clip.hook || shortTopic).substring(0, 55).trim();
  const isChallenge = /mrbeast|challenge|win|last to|survive|100|grocery|store|\$|million|crore|lakh/i.test(
    `${rawTopic} ${hookSnippet}`
  );

  const titles = isChallenge
    ? [
        `I Tried This Insane Challenge — End Tak Dekho! 😱`,
        `Last Second Twist In This Mega Challenge! 🤯`,
        `Kya Aap Ye Challenge Jeet Paate? Honest Reaction! 🔥`,
        `This Moment Changed The Whole Challenge! ⚡`,
        `No One Expected This Ending In The Challenge 👀`,
        `Watch What Happened When The Stakes Got Crazy! 💥`,
        `Itna Mushkil Challenge?! Watch Till The Final Second 🎯`,
        `1 Mistake Almost Ruined Everything In This Challenge! ⚠️`,
        `Real Pressure Test: Would You Survive This? 🤯`,
        `Best Moment From This Crazy Challenge! 🔥`,
      ]
    : [
        `${shortTopic} — Wait Till The End! 😱`,
        `99% Log Ye Important Detail Miss Kar Dete Hain! 🤯`,
        `This Single Moment Changed Everything! ⚡`,
        `Kya Aapne Ye Notice Kiya? Real Breakdown 🔥`,
        `No One Expected What Happened Next! 👀`,
        `Watch This Before You Scroll — Real Value Inside 🎯`,
        `1 Mistake Jo Sab Karte Hain (Must Watch!) ⚠️`,
        `The Most Insane Part Explained In 35 Seconds! 💡`,
        `Honest Reaction & Analysis: Watch Till End! 🚀`,
        `Is Baat Ne Poora Game Palat Diya! 💥`,
      ];

  const descriptions = [
    `Wait till the end for the craziest twist! 😱\nIs Short me dekho "${shortTopic}" ka sabse intense moment aur hamara honest breakdown.\n\n⚠️ Note: This is an independent commentary/reaction Short and is not officially affiliated with any creator.\n\nAap is situation me kya karte? Comments me zaroor batana! 👇`,
    `Kya aap ye pressure handle kar paate? 🤯\nWatch this crazy moment (${clip.startTime} - ${clip.endTime}) with fast Hinglish commentary & subtitles.\n\nAgar video pasand aaye to LIKE aur SUBSCRIBE zaroor karna aise hi daily viral Shorts ke liye! 🔔`,
    `Full focus rakho last 5 seconds par — wahan asli game palta hai! 🔥\nTopic: ${shortTopic}\n\nDaily engaging Hinglish Shorts aur breakdown ke liye channel ko abhi follow/subscribe karein! 🚀`,
  ];

  const hashtags = [
    "#shorts",
    "#youtubeshorts",
    "#viralshorts",
    "#trendingshorts",
    "#hindishorts",
    "#hinglish",
    "#challenge",
    "#crazychallenge",
    "#indianyoutube",
    "#reaction",
    "#storytime",
    "#fyp",
    "#explore",
    "#waitforend",
    "#mustwatch",
  ];

  const seoKeywords = [
    "youtube shorts viral",
    "hinglish shorts",
    "crazy challenge shorts",
    "indian youtube shorts",
    "high stakes challenge",
    "wait till the end shorts",
    "viral reaction hindi",
    "trending shorts india",
    "best challenge moments",
    "mrbeast style challenge hindi",
    "insane twist shorts",
    "entertainment shorts india",
  ];

  const pinnedComment =
    `Sach batana — agar aap is challenge me hote, to kitni der survive kar paate? 😅👇 Apna answer comment me likho, best comments ko ❤️ milega!`;

  const callToAction =
    `"Agar ye twist pasand aaya to abhi LIKE thoko, aur aise hi crazy Hinglish Shorts dekhne ke liye SUBSCRIBE button zaroor dabana!" 🔔🔥`;

  return {
    titles,
    descriptions,
    hashtags,
    seoKeywords,
    pinnedComment,
    callToAction,
  };
}

export function formatSeoPackAsText(clipTitle: string, pack: YouTubeSeoPack): string {
  return [
    `🚀 YOUTUBE SHORTS SEO PACK`,
    `Clip: ${clipTitle}`,
    ``,
    `1. 10 CATCHY VIRAL TITLES:`,
    ...pack.titles.map((t, i) => `   ${i + 1}. ${t}`),
    ``,
    `2. 3 ENGAGING DESCRIPTIONS:`,
    ...pack.descriptions.map((d, i) => `   --- Description ${i + 1} ---\n${d}\n`),
    `3. 15 RELEVANT HASHTAGS:`,
    `   ${pack.hashtags.join(" ")}`,
    ``,
    `4. SEO KEYWORDS (Tags):`,
    `   ${pack.seoKeywords.join(", ")}`,
    ``,
    `5. PINNED COMMENT:`,
    `   ${pack.pinnedComment}`,
    ``,
    `6. STRONG CALL TO ACTION (CTA):`,
    `   ${pack.callToAction}`,
  ].join("\n");
}
