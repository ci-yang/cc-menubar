import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { Badge } from "../components/Badge";

export const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // App name spring animation
  const titleScale = spring({
    frame,
    fps,
    config: { damping: 200 },
  });

  const titleOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Typewriter effect for tagline
  const tagline = "Real-time token usage & cost tracker for Claude Code";
  const charsToShow = Math.min(
    Math.floor(interpolate(frame, [20, 80], [0, tagline.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })),
    tagline.length
  );

  // Gradient background animation
  const gradientAngle = interpolate(frame, [0, 120], [135, 180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const gradientOpacity = interpolate(frame, [0, 30], [0, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle glow pulse
  const glowScale = interpolate(
    frame % 60,
    [0, 30, 60],
    [1, 1.05, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0a0a0f",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Gradient background orb */}
      <div
        style={{
          position: "absolute",
          width: 800,
          height: 800,
          borderRadius: "50%",
          background: `radial-gradient(circle, #8b5cf640 0%, #3b82f620 40%, transparent 70%)`,
          opacity: gradientOpacity,
          transform: `scale(${glowScale}) rotate(${gradientAngle}deg)`,
          filter: "blur(80px)",
        }}
      />

      {/* App name */}
      <div
        style={{
          fontSize: 80,
          fontWeight: 800,
          color: "#f8fafc",
          letterSpacing: "-2px",
          transform: `scale(${titleScale})`,
          opacity: titleOpacity,
          textAlign: "center",
          lineHeight: 1,
        }}
      >
        CC Menubar
      </div>

      {/* Accent line */}
      <div
        style={{
          width: interpolate(frame, [10, 40], [0, 200], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          height: 3,
          background: "linear-gradient(90deg, #8b5cf6, #3b82f6)",
          borderRadius: 2,
          marginTop: 20,
          marginBottom: 24,
        }}
      />

      {/* Tagline with typewriter effect */}
      <div
        style={{
          fontSize: 28,
          fontWeight: 400,
          color: "#94a3b8",
          textAlign: "center",
          height: 40,
          letterSpacing: "0.2px",
        }}
      >
        {tagline.slice(0, charsToShow)}
        <span
          style={{
            opacity: frame % 20 < 10 ? 1 : 0,
            color: "#8b5cf6",
          }}
        >
          |
        </span>
      </div>

      {/* Tech badges */}
      <div
        style={{
          display: "flex",
          gap: 20,
          marginTop: 48,
        }}
      >
        <Badge text="Tauri 2" color="#8b5cf6" delay={60} />
        <Badge text="React 19" color="#3b82f6" delay={70} />
        <Badge text="Rust" color="#f97316" delay={80} />
      </div>
    </AbsoluteFill>
  );
};
