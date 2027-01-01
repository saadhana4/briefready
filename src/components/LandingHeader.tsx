"use client";

import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandMark href="/" />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          <a
            href="#how-it-works"
            className="text-sm font-medium text-ink-muted hover:text-accent"
          >
            How it works
          </a>
          <a
            href="#features"
            className="text-sm font-medium text-ink-muted hover:text-accent"
          >
            Features
          </a>
          <a
            href="#compare"
            className="text-sm font-medium text-ink-muted hover:text-accent"
          >
            Why BriefReady
          </a>
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
