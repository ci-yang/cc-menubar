import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { AnimatedText } from "../components/AnimatedText";

interface StatRowProps {
  label: string;
  tokens: string;
  cost: string;
  delay: number;
}

const StatRow: React.FC<StatRowProps> = ({ label, tokens, cost, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
  });

  const opacity = interpolate(progress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const translateX = interpolate(progress, [0, 1], [30, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 0",
        borderBottom: "1px solid #ffffff10",
        opacity,
        transform: `translateX(${translateX}px)`,
      }}
    >
      <span style={{ fontSize: 16, color: "#94a3b8", fontWeight: 500 }}>
        {label}
      </span>
      <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <span style={{ fontSize: 16, color: "#cbd5e1", fontWeight: 500 }}>
          {tokens}
        </span>
        <span style={{ fontSize: 16, color: "#22c55e", fontWeight: 600 }}>
          {cost}
        </span>
      </div>
    </div>
  );
};

export const PopoverScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Card entrance
  const cardScale = spring({
    frame: frame - 5,
    fps,
    config: { damping: 200 },
  });

  const cardOpacity = interpolate(frame, [5, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Hero cost number scale-in
  const costScale = spring({
    frame: frame - 15,
    fps,
    config: { damping: 20, stiffness: 200 },
  });

  const costOpacity = interpolate(frame - 15, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Sparkline animation
  const sparklineProgress = interpolate(frame, [25, 60], [0, 1], {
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
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          width: 500,
          height: 500,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, #8b5cf620 0%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />

      {/* Section title */}
      <div style={{ marginBottom: 40 }}>
        <AnimatedText
          text="Menubar Popover"
          fontSize={48}
          fontWeight={700}
          color="#f8fafc"
          type="slide-up"
          style={{ textAlign: "center", letterSpacing: "-0.5px" }}
        />
      </div>

      {/* Popover mockup card */}
      <div
        style={{
          width: 420,
          borderRadius: 20,
          backgroundColor: "#12111a",
          border: "1px solid #ffffff15",
          padding: "32px 28px",
          transform: `scale(${cardScale})`,
          opacity: cardOpacity,
          boxShadow:
            "0 25px 60px rgba(0,0,0,0.5), 0 0 40px rgba(139,92,246,0.1)",
        }}
      >
        {/* Menubar indicator dot */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: 8,
          }}
        >
          <div
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: "#ffffff20",
            }}
          />
        </div>

        {/* Hero cost number */}
        <div
          style={{
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 500,
              color: "#94a3b8",
              marginBottom: 4,
              letterSpacing: "1px",
              textTransform: "uppercase",
            }}
          >
            Today&apos;s Cost
          </div>
          <div
            style={{
              fontSize: 56,
              fontWeight: 800,
              color: "#f8fafc",
              transform: `scale(${costScale})`,
              opacity: costOpacity,
              letterSpacing: "-2px",
              lineHeight: 1.1,
            }}
          >
            $12.47
          </div>
        </div>

        {/* Mini sparkline */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: 20,
          }}
        >
          <svg width="200" height="40" viewBox="0 0 200 40">
            <defs>
              <linearGradient
                id="sparkGrad"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path
              d={`M0,35 L20,30 L40,32 L60,25 L80,28 L100,18 L120,22 L140,12 L160,15 L180,8 L200,5`}
              fill="none"
              stroke="#8b5cf6"
              strokeWidth={2}
              strokeDasharray={400}
              strokeDashoffset={interpolate(sparklineProgress, [0, 1], [400, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
            />
            <path
              d={`M0,35 L20,30 L40,32 L60,25 L80,28 L100,18 L120,22 L140,12 L160,15 L180,8 L200,5 L200,40 L0,40 Z`}
              fill="url(#sparkGrad)"
              opacity={sparklineProgress}
            />
          </svg>
        </div>

        {/* Stat rows */}
        <StatRow label="Today" tokens="842K tokens" cost="$12.47" delay={30} />
        <StatRow
          label="This Week"
          tokens="3.2M tokens"
          cost="$47.83"
          delay={38}
        />
        <StatRow
          label="This Period"
          tokens="12.8M tokens"
          cost="$189.20"
          delay={46}
        />
      </div>
    </AbsoluteFill>
  );
};
