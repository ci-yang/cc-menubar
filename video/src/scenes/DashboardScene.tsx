import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { AnimatedText } from "../components/AnimatedText";

const TAB_LABELS = ["Overview", "Activity", "Quota", "Settings"];

const AreaChart: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame - delay, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: "#1e1b4b33",
        borderRadius: 16,
        padding: 20,
        opacity,
        border: "1px solid #ffffff08",
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "#94a3b8",
          marginBottom: 12,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        Token Usage
      </div>
      <svg width="100%" height="140" viewBox="0 0 300 140">
        <defs>
          <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path
          d="M0,120 C30,110 60,90 90,85 C120,80 150,60 180,50 C210,40 240,30 270,20 L300,15"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth={2.5}
          strokeDasharray={500}
          strokeDashoffset={interpolate(progress, [0, 1], [500, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <path
          d="M0,120 C30,110 60,90 90,85 C120,80 150,60 180,50 C210,40 240,30 270,20 L300,15 L300,140 L0,140 Z"
          fill="url(#areaGrad)"
          opacity={progress}
        />
      </svg>
    </div>
  );
};

const DonutChart: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
  });

  const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const circumference = 2 * Math.PI * 52;
  const segments = [
    { color: "#8b5cf6", fraction: 0.45 },
    { color: "#3b82f6", fraction: 0.35 },
    { color: "#22c55e", fraction: 0.2 },
  ];

  let offset = 0;

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: "#1e1b4b33",
        borderRadius: 16,
        padding: 20,
        opacity,
        border: "1px solid #ffffff08",
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "#94a3b8",
          marginBottom: 12,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        Model Distribution
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: 140,
        }}
      >
        <svg width="130" height="130" viewBox="0 0 120 120">
          {segments.map((seg, i) => {
            const dashLen = circumference * seg.fraction * progress;
            const dashGap = circumference - dashLen;
            const strokeDashoffset = -offset * progress;
            offset += circumference * seg.fraction;
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${dashLen} ${dashGap}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />
            );
          })}
          <text
            x="60"
            y="56"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="20"
            fontWeight="700"
          >
            3
          </text>
          <text
            x="60"
            y="72"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="11"
            fontWeight="500"
          >
            models
          </text>
        </svg>
      </div>
    </div>
  );
};

const BarChart: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
  });

  const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const barHeights = [50, 80, 65, 95, 75, 110, 90];
  const barColors = ["#8b5cf6", "#3b82f6", "#8b5cf6", "#3b82f6", "#8b5cf6", "#3b82f6", "#22c55e"];

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: "#1e1b4b33",
        borderRadius: 16,
        padding: 20,
        opacity,
        border: "1px solid #ffffff08",
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "#94a3b8",
          marginBottom: 12,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        Daily Cost
      </div>
      <svg width="100%" height="140" viewBox="0 0 300 140">
        {barHeights.map((h, i) => (
          <rect
            key={i}
            x={i * 42 + 8}
            y={140 - h * progress}
            width={30}
            height={h * progress}
            rx={4}
            fill={barColors[i]}
            opacity={0.8}
          />
        ))}
      </svg>
    </div>
  );
};

const HeatmapGrid: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Generate a 7x5 heatmap grid
  const rows = 5;
  const cols = 7;
  const cellSize = 22;
  const gap = 4;

  // Predefined intensity values (0 to 1)
  const intensities = [
    [0.1, 0.3, 0.5, 0.8, 0.4, 0.2, 0.6],
    [0.4, 0.7, 0.9, 0.6, 0.3, 0.5, 0.8],
    [0.2, 0.5, 0.7, 1.0, 0.8, 0.4, 0.3],
    [0.6, 0.3, 0.4, 0.7, 0.9, 0.6, 0.5],
    [0.1, 0.2, 0.6, 0.5, 0.7, 0.8, 0.4],
  ];

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: "#1e1b4b33",
        borderRadius: 16,
        padding: 20,
        opacity,
        border: "1px solid #ffffff08",
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "#94a3b8",
          marginBottom: 12,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        Activity Heatmap
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: 140,
        }}
      >
        <svg
          width={cols * (cellSize + gap)}
          height={rows * (cellSize + gap)}
          viewBox={`0 0 ${cols * (cellSize + gap)} ${rows * (cellSize + gap)}`}
        >
          {Array.from({ length: rows }).map((_, row) =>
            Array.from({ length: cols }).map((_, col) => {
              const intensity = intensities[row][col];
              const cellDelay = delay + (row * cols + col) * 0.5;
              const cellOpacity = interpolate(
                frame - cellDelay,
                [0, 10],
                [0, intensity],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }
              );
              return (
                <rect
                  key={`${row}-${col}`}
                  x={col * (cellSize + gap)}
                  y={row * (cellSize + gap)}
                  width={cellSize}
                  height={cellSize}
                  rx={4}
                  fill="#22c55e"
                  opacity={cellOpacity}
                />
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
};

export const DashboardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0a0a0f",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 80px",
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          bottom: -200,
          left: -100,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, #3b82f620 0%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />

      {/* Section title */}
      <div style={{ marginBottom: 32 }}>
        <AnimatedText
          text="Dashboard Analytics"
          fontSize={48}
          fontWeight={700}
          color="#f8fafc"
          type="slide-up"
          style={{ textAlign: "center", letterSpacing: "-0.5px" }}
        />
      </div>

      {/* Tab bar */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 32,
          backgroundColor: "#ffffff08",
          borderRadius: 12,
          padding: 4,
        }}
      >
        {TAB_LABELS.map((label, i) => {
          const tabProgress = spring({
            frame: frame - (10 + i * 6),
            fps,
            config: { damping: 200 },
          });

          const tabOpacity = interpolate(tabProgress, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={label}
              style={{
                padding: "10px 28px",
                borderRadius: 8,
                backgroundColor: i === 0 ? "#8b5cf630" : "transparent",
                border:
                  i === 0 ? "1px solid #8b5cf650" : "1px solid transparent",
                opacity: tabOpacity,
              }}
            >
              <span
                style={{
                  fontSize: 16,
                  fontWeight: i === 0 ? 600 : 400,
                  color: i === 0 ? "#c4b5fd" : "#94a3b8",
                }}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Charts grid - 2x2 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          width: "100%",
          maxWidth: 1400,
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          <AreaChart delay={20} />
          <DonutChart delay={28} />
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <BarChart delay={36} />
          <HeatmapGrid delay={44} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
