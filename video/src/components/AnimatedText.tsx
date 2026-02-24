import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface AnimatedTextProps {
  text: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  delay?: number;
  style?: React.CSSProperties;
  type?: "fade" | "slide-up" | "spring-scale";
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  fontSize = 24,
  fontWeight = 400,
  color = "#f8fafc",
  delay = 0,
  style = {},
  type = "fade",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (type === "spring-scale") {
    const scale = spring({
      frame: frame - delay,
      fps,
      config: { damping: 200 },
    });

    const opacity = interpolate(frame - delay, [0, 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    return (
      <div
        style={{
          fontSize,
          fontWeight,
          color,
          transform: `scale(${scale})`,
          opacity,
          ...style,
        }}
      >
        {text}
      </div>
    );
  }

  if (type === "slide-up") {
    const progress = spring({
      frame: frame - delay,
      fps,
      config: { damping: 200 },
    });

    const translateY = interpolate(progress, [0, 1], [40, 0], {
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
          fontSize,
          fontWeight,
          color,
          transform: `translateY(${translateY}px)`,
          opacity,
          ...style,
        }}
      >
        {text}
      </div>
    );
  }

  // Default: fade
  const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        fontSize,
        fontWeight,
        color,
        opacity,
        ...style,
      }}
    >
      {text}
    </div>
  );
};
