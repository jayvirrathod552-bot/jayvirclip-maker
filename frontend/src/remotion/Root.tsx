import React from "react";
import { Composition } from "remotion";
import { ShortsComposition, ShortsCompositionProps } from "./ShortsComposition";

export const RemotionRoot: React.FC = () => {
  const defaultProps: ShortsCompositionProps = {
    title: "How to Scale Local AI Video",
    hookText: "The #1 Secret Behind 1M Views",
    viralScore: 96,
    captions: [
      { word: "Stop", start: 0.1, end: 0.5 },
      { word: "wasting", start: 0.5, end: 1.0 },
      { word: "money", start: 1.0, end: 1.5 },
      { word: "on", start: 1.5, end: 1.8 },
      { word: "cloud", start: 1.8, end: 2.2 },
      { word: "APIs", start: 2.2, end: 2.7 },
      { word: "when", start: 2.8, end: 3.1 },
      { word: "local", start: 3.1, end: 3.5 },
      { word: "AI", start: 3.5, end: 3.9 },
      { word: "runs", start: 4.0, end: 4.4 },
      { word: "faster.", start: 4.4, end: 5.0 },
    ],
  };

  return (
    <>
      <Composition
        id="OpusShort"
        component={ShortsComposition as any}
        durationInFrames={30 * 15} // 15 seconds demo
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultProps as any}
      />
    </>
  );
};
