"use client";

import type { VerificationStatus } from "@/lib/types";

interface StatusDotProps {
  status: VerificationStatus;
  className?: string;
}

export function StatusDot({ status, className = "" }: StatusDotProps) {
  const dotColor =
    status === "Confirmed"
      ? "bg-[var(--confirmed-dot)]"
      : status === "Unclear"
        ? "bg-[var(--unclear-dot)]"
        : "bg-[var(--missing-dot)]";

  const textColor =
    status === "Confirmed"
      ? "text-confirmed-text"
      : status === "Unclear"
        ? "text-unclear-text"
        : "text-missing-text";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 text-xs font-semibold ${textColor} ${className}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${dotColor}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}
