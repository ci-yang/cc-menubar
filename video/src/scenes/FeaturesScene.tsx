import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
} from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FeatureCard } from "../components/FeatureCard";

const features = [
  {
    title: "Zero Config",
    description: "Reads ~/.claude/ data automatically",
    icon: "\u26A1",
    color: "#8b5cf6",
  },
  {
    title: "100% Offline",
    description: "All data stays on your machine",
    icon: "\uD83D\uDD12",
    color: "#22c55e",
  },
  {
    title: "Real-time Updates",
    description: "File watcher with instant refresh",
    icon: "\uD83D\uDD04",
    color: "#3b82f6",
  },
  {
    title: "Dark Mode",
    description: "Follows macOS system theme",
    icon: "\uD83C\uDF19",
    color: "#f59e0b",
  },
];

export const FeaturesScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Background gradient opacity
  const bgOpacity = interpolate(frame, [0, 20], [0, 0.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0a0a0f",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 120px",
      }}
    >
      {/* Background accent */}
      <div
        style={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, #8b5cf640 0%, transparent 70%)",
          opacity: bgOpacity,
          filter: "blur(60px)",
        }}
      />

      {/* Section title */}
      <div style={{ marginBottom: 60 }}>
        <AnimatedText
          text="Key Features"
          fontSize={56}
          fontWeight={700}
          color="#f8fafc"
          type="slide-up"
          style={{ textAlign: "center", letterSpacing: "-1px" }}
        />
      </div>

      {/* Feature cards grid - 2x2 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 20,
          width: "100%",
          maxWidth: 1400,
        }}
      >
        <div style={{ display: "flex", gap: 20 }}>
          <div style={{ flex: 1 }}>
            <FeatureCard
              title={features[0].title}
              description={features[0].description}
              icon={features[0].icon}
              accentColor={features[0].color}
              delay={15}
            />
          </div>
          <div style={{ flex: 1 }}>
            <FeatureCard
              title={features[1].title}
              description={features[1].description}
              icon={features[1].icon}
              accentColor={features[1].color}
              delay={25}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <div style={{ flex: 1 }}>
            <FeatureCard
              title={features[2].title}
              description={features[2].description}
              icon={features[2].icon}
              accentColor={features[2].color}
              delay={35}
            />
          </div>
          <div style={{ flex: 1 }}>
            <FeatureCard
              title={features[3].title}
              description={features[3].description}
              icon={features[3].icon}
              accentColor={features[3].color}
              delay={45}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
