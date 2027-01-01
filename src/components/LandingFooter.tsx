import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <BrandMark href="/" />
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-ink-subtle">
            Evidence-backed project briefs without hidden assumptions. Emails
            and phone numbers are masked before AI calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-ink-muted">
          <a href="#how-it-works" className="hover:text-accent">
            How it works
          </a>
          <a href="#features" className="hover:text-accent">
            Features
          </a>
          <Link
            href="/workspace"
            className="font-semibold text-accent hover:underline"
          >
            Open workspace
          </Link>
        </div>
      </div>
    </footer>
  );
}
