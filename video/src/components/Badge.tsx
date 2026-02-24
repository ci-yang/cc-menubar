import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface BadgeProps {
  text: string;
  color: string;
  delay?: number;
}

export const Badge: React.FC<BadgeProps> = ({ text, color, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({
    frame: frame - delay,
    fps,
    config: { damping: 20, stiffness: 200 },
  });

  const opacity = interpolate(frame - delay, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 24px",
        borderRadius: 50,
        backgroundColor: `${color}20`,
        border: `2px solid ${color}60`,
        transform: `scale(${scale})`,
        opacity,
      }}
    >
      <span
        style={{
          fontSize: 20,
          fontWeight: 600,
          color,
          letterSpacing: "0.5px",
        }}
      >
        {text}
      </span>
    </div>
  );
};
