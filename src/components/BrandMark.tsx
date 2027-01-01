"use client";

import Link from "next/link";
import { FileCheck2 } from "lucide-react";

interface BrandMarkProps {
  href?: string;
}

export function BrandMark({ href = "/" }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 rounded-lg py-0.5 focus-visible:outline-offset-4"
    >
      <span
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-btn)] text-[var(--accent-btn-text)] shadow-xs transition group-hover:opacity-95"
        aria-hidden="true"
      >
        <FileCheck2 className="h-4 w-4" />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight text-ink">
        Brief<em className="italic text-accent">Ready</em>
      </span>
    </Link>
  );
}
