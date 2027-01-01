"use client";

import { useState } from "react";
import { Check, Link2, ShieldCheck } from "lucide-react";
import { StatusDot } from "./StatusDot";

type PreviewTab = "review" | "brief" | "client";

const PREVIEW_ROWS = [
  {
    id: "pages",
    phrase: "Home and Pricing pages",
    quote: "We need a site with Home and Pricing pages for our launch.",
    status: "Confirmed" as const,
    note: "Exact quote verified — ready for scope.",
  },
  {
    id: "design",
    phrase: "Modern design ASAP",
    quote: "Make it look modern and launch ASAP before our event.",
    status: "Unclear" as const,
    note: "Vague words flagged: modern, ASAP.",
  },
  {
    id: "budget",
    phrase: "Budget",
    quote: null,
    status: "Missing" as const,
    note: "Not mentioned — required before kickoff.",
  },
];

/**
 * Interactive illustrative product preview clearly labelled "Example".
 */
export function LandingPreview() {
  const [tab, setTab] = useState<PreviewTab>("review");
  const [activeId, setActiveId] = useState<string>("design");
  const [clientPick, setClientPick] = useState<string>("");

  const activeRow =
    PREVIEW_ROWS.find((r) => r.id === activeId) ?? PREVIEW_ROWS[0];

  return (
    <div
      className="window-frame animate-fade-up overflow-hidden rounded-2xl"
      aria-label="Interactive example preview of BriefReady"
    >
      {/* Window chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-inset px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        </div>

        <div className="hidden items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1 font-mono text-[11px] text-ink-subtle sm:inline-flex">
          briefready.app/workspace
        </div>

        <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
          Example
        </span>
      </div>

      {/* Mini workspace tabs */}
      <div
        role="tablist"
        aria-label="Preview modes"
        className="flex items-center gap-1 border-b border-line bg-surface px-4"
      >
        {(
          [
            { id: "review", label: "Quote review" },
            { id: "brief", label: "Brief draft" },
            { id: "client", label: "Client link" },
          ] as const
        ).map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={`relative px-3 py-2.5 text-xs font-semibold transition-colors ${
                selected ? "text-accent" : "text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 right-0 h-0.5 bg-accent transition-opacity ${
                  selected ? "opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="min-h-[280px] bg-surface p-5 sm:p-6">
        {tab === "review" && (
          <div className="animate-tab-in grid gap-5 md:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-xl border border-line bg-surface-inset p-4">
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-medium text-ink-subtle">
                <span>Client message</span>
                <span className="inline-flex items-center gap-1 text-accent">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  1 email masked
                </span>
              </div>
              <p className="text-xs leading-[1.85] text-ink-muted">
                Hi team —{" "}
                <span
                  className={
                    activeRow.id === "pages"
                      ? "quote-highlight quote-highlight-confirmed font-medium"
                      : ""
                  }
                >
                  We need a site with Home and Pricing pages for our launch.
                </span>{" "}
                <span
                  className={
                    activeRow.id === "design"
                      ? "quote-highlight quote-highlight-unclear font-medium"
                      : ""
                  }
                >
                  Make it look modern and launch ASAP before our event.
                </span>{" "}
                Reach me at <code className="font-mono text-[11px] text-accent">[EMAIL_1]</code>.
              </p>
            </div>

            <div className="flex flex-col">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Click a row to highlight
              </p>
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {PREVIEW_ROWS.map((row) => {
                  const selected = row.id === activeId;
                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActiveId(row.id)}
                        className={`w-full px-3.5 py-3 text-left transition ${
                          selected ? "bg-accent-soft/80" : "hover:bg-surface-subtle/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-ink">
                            {row.phrase}
                          </span>
                          <StatusDot status={row.status} />
                        </div>
                        <p className="mt-1 text-[11px] text-ink-subtle">
                          {row.note}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {tab === "brief" && (
          <div className="animate-tab-in space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <p className="font-display text-sm font-bold text-ink">
                  Launch Website Brief
                </p>
                <p className="text-[11px] text-ink-subtle">
                  Confirmed facts only — assumptions never prefill
                </p>
              </div>
              <span className="font-mono text-[11px] font-semibold text-accent">
                1 / 6 confirmed
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface-inset p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Pages / scope
                </p>
                <p className="mt-1 text-xs font-medium text-ink">
                  Home and Pricing pages
                </p>
              </div>
              <div className="rounded-xl border border-unclear-border bg-unclear-bg p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-unclear-text">
                  Deadline
                </p>
                <p className="mt-1 text-xs italic text-unclear-text">
                  To be confirmed
                </p>
              </div>
              <div className="rounded-xl border border-unclear-border bg-unclear-bg p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-unclear-text">
                  Budget
                </p>
                <p className="mt-1 text-xs italic text-unclear-text">
                  To be confirmed
                </p>
              </div>
              <div className="rounded-xl border border-unclear-border bg-unclear-bg p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-unclear-text">
                  Content provider
                </p>
                <p className="mt-1 text-xs italic text-unclear-text">
                  To be confirmed
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "client" && (
          <div className="animate-tab-in mx-auto max-w-md space-y-3">
            <div className="flex items-center justify-between text-[11px] text-ink-subtle">
              <span className="inline-flex items-center gap-1.5 font-medium text-accent">
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                No login required
              </span>
              <span className="font-mono">Question 1 / 3</span>
            </div>
            <p className="font-display text-sm font-bold text-ink">
              What do you mean by “modern” and “ASAP”?
            </p>
            <div className="space-y-2">
              {[
                "Clean editorial site, launching in 3 weeks",
                "Template refresh, launching in 2 weeks",
                "Something else",
              ].map((opt) => {
                const active = clientPick === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setClientPick(opt)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? "border-accent-violet bg-accent-soft text-ink"
                        : "border-line bg-surface-inset text-ink-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    <span>{opt}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
