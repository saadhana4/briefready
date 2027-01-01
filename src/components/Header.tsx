"use client";

import { FileCheck2, RotateCcw } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  hasAnalysis: boolean;
  onReset: () => void;
}

export function Header({ hasAnalysis, onReset }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent"
            aria-hidden="true"
          >
            <FileCheck2 className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-ink">
            BriefReady
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasAnalysis && (
            <button
              type="button"
              onClick={onReset}
              className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-muted hover:border-line-strong hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New request</span>
            </button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
