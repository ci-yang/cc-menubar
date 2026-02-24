import React, { useMemo } from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  random,
} from "remotion";
import { AnimatedText } from "../components/AnimatedText";

interface ParticleProps {
  index: number;
}

const Particle: React.FC<ParticleProps> = ({ index }) => {
  const frame = useCurrentFrame();

  const config = useMemo(() => {
    const seed = `particle-${index}`;
    return {
      x: random(seed + "-x") * 1920,
      y: random(seed + "-y") * 1080,
      size: random(seed + "-size") * 3 + 1,
      speed: random(seed + "-speed") * 0.8 + 0.2,
      delay: random(seed + "-delay") * 40,
      color:
        random(seed + "-color") > 0.5
          ? "#8b5cf6"
          : random(seed + "-color2") > 0.5
            ? "#3b82f6"
            : "#22c55e",
    };
  }, [index]);

  const opacity = interpolate(
    frame - config.delay,
    [0, 15, 90, 120],
    [0, 0.6, 0.6, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const y = config.y - frame * config.speed;
  const x = config.x + Math.sin(frame * 0.05 + index) * 20;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: config.size,
        height: config.size,
        borderRadius: "50%",
        backgroundColor: config.color,
        opacity,
        boxShadow: `0 0 ${config.size * 3}px ${config.color}60`,
      }}
    />
  );
};

export const ClosingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "Open Source" spring entrance
  const titleScale = spring({
    frame: frame - 5,
    fps,
    config: { damping: 200 },
  });

  const titleOpacity = interpolate(frame, [5, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // GitHub URL slide up
  const urlProgress = spring({
    frame: frame - 25,
    fps,
    config: { damping: 200 },
  });

  const urlTranslateY = interpolate(urlProgress, [0, 1], [30, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const urlOpacity = interpolate(urlProgress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // "Built with" fade in
  const builtWithOpacity = interpolate(frame - 50, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Background gradient
  const bgOpacity = interpolate(frame, [0, 30], [0, 0.2], {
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
      {/* Background gradients */}
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, #8b5cf630 0%, #3b82f615 40%, transparent 70%)",
          opacity: bgOpacity,
          filter: "blur(100px)",
        }}
      />

      {/* Particles */}
      {Array.from({ length: 40 }).map((_, i) => (
        <Particle key={i} index={i} />
      ))}

      {/* "Open Source" text */}
      <div
        style={{
          fontSize: 72,
          fontWeight: 800,
          color: "#f8fafc",
          transform: `scale(${titleScale})`,
          opacity: titleOpacity,
          letterSpacing: "-2px",
          marginBottom: 24,
          textAlign: "center",
        }}
      >
        Open Source
      </div>

      {/* GitHub icon + URL */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          transform: `translateY(${urlTranslateY}px)`,
          opacity: urlOpacity,
          marginBottom: 48,
        }}
      >
        {/* GitHub icon SVG */}
        <svg width="28" height="28" viewBox="0 0 24 24" fill="#f8fafc">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
        <span
          style={{
            fontSize: 24,
            fontWeight: 500,
            color: "#94a3b8",
          }}
        >
          github.com/ci-yang/cc-menubar
        </span>
      </div>

      {/* Divider line */}
      <div
        style={{
          width: interpolate(frame - 40, [0, 20], [0, 300], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          height: 1,
          backgroundColor: "#ffffff15",
          marginBottom: 32,
        }}
      />

      {/* "Built with" section */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          opacity: builtWithOpacity,
        }}
      >
        <AnimatedText
          text="Built with"
          fontSize={18}
          fontWeight={500}
          color="#64748b"
          delay={55}
          style={{ letterSpacing: "2px", textTransform: "uppercase" }}
        />
        <div
          style={{
            display: "flex",
            gap: 32,
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 20, fontWeight: 600, color: "#8b5cf6" }}>
            Tauri 2
          </span>
          <span style={{ fontSize: 16, color: "#333" }}>|</span>
          <span style={{ fontSize: 20, fontWeight: 600, color: "#3b82f6" }}>
            React 19
          </span>
          <span style={{ fontSize: 16, color: "#333" }}>|</span>
          <span style={{ fontSize: 20, fontWeight: 600, color: "#f97316" }}>
            Rust
          </span>
          <span style={{ fontSize: 16, color: "#333" }}>|</span>
          <span style={{ fontSize: 20, fontWeight: 600, color: "#22c55e" }}>
            shadcn/ui
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
