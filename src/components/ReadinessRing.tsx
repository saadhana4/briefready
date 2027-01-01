"use client";

import { useEffect, useState } from "react";
import { AnimatedCount } from "./AnimatedCount";

interface ReadinessRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

/**
 * Animated SVG readiness ring adapting cleanly to both light and dark themes.
 */
export function ReadinessRing({
  score,
  size = 64,
  strokeWidth = 5,
  label = "Readiness score",
}: ReadinessRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") {
      setAnimatedScore(clamped);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setAnimatedScore(clamped);
      return;
    }
    const id = requestAnimationFrame(() => setAnimatedScore(clamped));
    return () => cancelAnimationFrame(id);
  }, [clamped]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedScore / 100) * circumference;

  const strokeColor =
    clamped >= 85
      ? "var(--confirmed-dot)"
      : clamped >= 50
        ? "var(--unclear-dot)"
        : "var(--missing-dot)";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${clamped} percent`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: "stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      <span
        className="font-display absolute font-bold tracking-tight text-ink"
        style={{ fontSize: size >= 76 ? "1.15rem" : "0.9rem" }}
      >
        <AnimatedCount value={clamped} durationMs={480} suffix="%" />
      </span>
    </div>
  );
}
