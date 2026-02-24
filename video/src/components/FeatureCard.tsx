import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface FeatureCardProps {
  title: string;
  description: string;
  accentColor: string;
  icon: string;
  delay?: number;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  description,
  accentColor,
  icon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
  });

  const translateY = interpolate(progress, [0, 1], [60, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const opacity = interpolate(progress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "24px 32px",
        borderRadius: 16,
        backgroundColor: "#1e1b4b33",
        borderLeft: `4px solid ${accentColor}`,
        transform: `translateY(${translateY}px)`,
        opacity,
        backdropFilter: "blur(10px)",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 12,
          backgroundColor: `${accentColor}20`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 28,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: "#f8fafc",
            letterSpacing: "-0.3px",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 16,
            fontWeight: 400,
            color: "#94a3b8",
            lineHeight: 1.4,
          }}
        >
          {description}
        </div>
      </div>
    </div>
  );
};
