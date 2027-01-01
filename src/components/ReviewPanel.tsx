"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import {
  CATEGORY_LABELS,
  type AnalysisResult,
  type ItemCategory,
  type VerificationStatus,
} from "@/lib/types";
import type { ActiveHighlight } from "./SourcePanel";
import { StatusDot } from "./StatusDot";

interface ReviewPanelProps {
  analysis: AnalysisResult;
  activeHighlightId: string | null;
  onSelectHighlight: (highlight: ActiveHighlight) => void;
}

type ReviewFilter = "all" | "Confirmed" | "Unclear" | "Missing" | "failed_quote";

const CATEGORY_ORDER: ItemCategory[] = [
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
];

function QuoteStatus({
  quote,
  verified,
}: {
  quote: string | null;
  verified: boolean;
}) {
  if (!quote) return null;
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-subtle">
        <ShieldCheck className="h-3 w-3 text-confirmed-text" aria-hidden="true" />
        Verified quote
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-missing-text">
      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
      Quote mismatch
    </span>
  );
}

export function ReviewPanel({
  analysis,
  activeHighlightId,
  onSelectHighlight,
}: ReviewPanelProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");

  const filterMatches = (item: {
    status: VerificationStatus;
    quote: string | null;
    quoteVerified: boolean;
  }) => {
    if (filter === "all") return true;
    if (filter === "failed_quote") {
      return Boolean(item.quote && !item.quoteVerified);
    }
    return item.status === filter;
  };

  return (
    <div className="animate-tab-in space-y-6">
      {/* Quiet inline filter strip */}
      <div
        role="group"
        aria-label="Filter extracted points"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(
          [
            { id: "all", label: "All" },
            { id: "Confirmed", label: "Confirmed" },
            { id: "Unclear", label: "Unclear" },
            { id: "Missing", label: "Missing" },
            {
              id: "failed_quote",
              label: `Failed quotes (${analysis.summary.failedQuotesCount})`,
            },
          ] as const
        ).map((pill) => {
          const active = filter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              aria-pressed={active}
              className={`btn-press h-8 rounded-lg px-3 text-xs font-medium ${
                active
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Quiet wording flags summary */}
      {(analysis.requestVagueTerms.length > 0 ||
        analysis.requestHedgedTerms.length > 0) && (
        <div className="rounded-2xl border border-line bg-surface-subtle/60 px-5 py-4">
          <p className="text-xs font-semibold text-ink">
            Flagged wording in request
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {analysis.requestVagueTerms.length > 0 && (
              <>
                <span className="font-semibold text-accent">Vague:</span>{" "}
                {analysis.requestVagueTerms.join(", ")}
              </>
            )}
            {analysis.requestVagueTerms.length > 0 &&
              analysis.requestHedgedTerms.length > 0 && (
                <span className="mx-2 text-line-strong">&middot;</span>
              )}
            {analysis.requestHedgedTerms.length > 0 && (
              <>
                <span className="font-semibold text-unclear-text">Hedged:</span>{" "}
                {analysis.requestHedgedTerms.join(", ")}
              </>
            )}
          </p>
        </div>
      )}

      {/* Fixed 6 required decisions */}
      <section aria-labelledby="decisions-heading" className="card-minimal rounded-2xl">
        <div className="border-b border-line px-5 py-4">
          <h3
            id="decisions-heading"
            className="font-display text-sm font-semibold text-ink"
          >
            Required decisions
          </h3>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Click a row to highlight its quote on the left.
          </p>
        </div>

        <ul className="divide-y divide-line">
          {analysis.decisions.filter(filterMatches).map((decision) => {
            const highlightId = `decision-${decision.key}`;
            const isSelected = activeHighlightId === highlightId;
            return (
              <li key={decision.key}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectHighlight({
                      id: highlightId,
                      quote: decision.quote,
                      status: decision.status,
                      label: decision.label,
                      quoteVerified: decision.quoteVerified,
                    })
                  }
                  className={`w-full px-5 py-4 text-left transition ${
                    isSelected
                      ? "bg-accent-soft/80"
                      : "hover:bg-surface-subtle/65"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">
                        {decision.label}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {decision.summary}
                      </p>
                    </div>
                    <StatusDot status={decision.status} />
                  </div>

                  {decision.quote && (
                    <blockquote className="mt-2.5 border-l-2 border-line-strong pl-3 text-xs italic text-ink-muted">
                      “{decision.quote}”
                    </blockquote>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-subtle">
                    <QuoteStatus
                      quote={decision.quote}
                      verified={decision.quoteVerified}
                    />
                    <span>{decision.reason}</span>
                  </div>
                </button>
              </li>
            );
          })}
          {analysis.decisions.filter(filterMatches).length === 0 && (
            <li className="px-5 py-6 text-center text-xs text-ink-subtle">
              No required decisions match this filter.
            </li>
          )}
        </ul>
      </section>

      {/* Extracted items by category */}
      {CATEGORY_ORDER.map((category) => {
        const items = analysis.items
          .filter((i) => i.category === category)
          .filter(filterMatches);
        if (items.length === 0) return null;

        return (
          <section
            key={category}
            aria-labelledby={`cat-${category}`}
            className="card-minimal rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h3
                id={`cat-${category}`}
                className="font-display text-sm font-semibold text-ink"
              >
                {CATEGORY_LABELS[category]}
              </h3>
              <span className="font-mono text-xs text-ink-subtle">
                {items.length}
              </span>
            </div>

            <ul className="divide-y divide-line">
              {items.map((item) => {
                const isSelected = activeHighlightId === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        onSelectHighlight({
                          id: item.id,
                          quote: item.quote,
                          status: item.status,
                          label: item.summary,
                          quoteVerified: item.quoteVerified,
                        })
                      }
                      className={`w-full px-5 py-4 text-left transition ${
                        isSelected
                          ? "bg-accent-soft/80"
                          : "hover:bg-surface-subtle/65"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 text-sm font-medium text-ink">
                          {item.summary}
                        </p>
                        <StatusDot status={item.status} />
                      </div>

                      {item.quote && (
                        <blockquote className="mt-2.5 border-l-2 border-line-strong pl-3 text-xs italic text-ink-muted">
                          “{item.quote}”
                        </blockquote>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-subtle">
                        <QuoteStatus
                          quote={item.quote}
                          verified={item.quoteVerified}
                        />
                        {item.vagueTerms.length > 0 && (
                          <span className="text-accent">
                            Vague: {item.vagueTerms.join(", ")}
                          </span>
                        )}
                        {item.hedgedTerms.length > 0 && (
                          <span className="text-unclear-text">
                            Hedged: {item.hedgedTerms.join(", ")}
                          </span>
                        )}
                        {item.statusReasons.length > 0 && (
                          <span>{item.statusReasons.join(" ")}</span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
