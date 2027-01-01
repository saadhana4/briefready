"use client";

import { useEffect, useState } from "react";

interface AnimatedCountProps {
  value: number;
  durationMs?: number;
  suffix?: string;
}

/**
 * Gently counts up a numeric stat once on mount/change, respecting reduced motion.
 */
export function AnimatedCount({
  value,
  durationMs = 420,
  suffix = "",
}: AnimatedCountProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (typeof window === "undefined") {
      setDisplay(value);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || value === 0) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const start = performance.now();

    function step(now: number) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    }

    setDisplay(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}
