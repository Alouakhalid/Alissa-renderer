import React from "react";
import { Composition, AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
const Short: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  const op = interpolate(f, [0, 12], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(160deg,#0b1020,#3b1d6e)", alignItems: "center", justifyContent: "center", fontFamily: "Arial, sans-serif" }}>
      <div style={{ color: "white", fontSize: 120, fontWeight: 800, transform: `scale(${0.7 + 0.3 * s})`, opacity: op, textAlign: "center", direction: "rtl" }}>أنا إليسا</div>
      <div style={{ color: "#a5b4fc", fontSize: 56, marginTop: 40, opacity: op }}>Alissa test render</div>
    </AbsoluteFill>
  );
};
export const Root: React.FC = () => <Composition id="Short" component={Short} durationInFrames={150} fps={30} width={1080} height={1920} />;
