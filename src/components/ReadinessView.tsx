"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import type {
  BlockerSeverity,
  RankedBlocker,
  ReadinessReport,
} from "@/lib/readiness";
import { ReadinessRing } from "./ReadinessRing";
import { AnimatedCount } from "./AnimatedCount";
import { StatusDot } from "./StatusDot";

interface ReadinessViewProps {
  report: ReadinessReport;
  onHighlightBlocker: (blocker: RankedBlocker) => void;
  onOpenQuestions: () => void;
}

function SeverityLabel({ severity }: { severity: BlockerSeverity }) {
  const color =
    severity === "Critical"
      ? "text-missing-text"
      : severity === "Major"
        ? "text-unclear-text"
        : "text-ink-subtle";
  return (
    <span className={`text-[11px] font-semibold ${color}`}>
      {severity} blocker
    </span>
  );
}

export function ReadinessView({
  report,
  onHighlightBlocker,
  onOpenQuestions,
}: ReadinessViewProps) {
  return (
    <div className="animate-tab-in space-y-6">
      <section className="card-minimal rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <ReadinessRing score={report.score} size={76} strokeWidth={6} />
            <div>
              <p className="text-xs font-medium text-ink-subtle">
                {report.tier}
              </p>
              <h2 className="mt-0.5 font-display text-base font-semibold text-ink">
                Kickoff readiness
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {report.confirmedDecisions} of {report.totalDecisions} required
                decisions confirmed.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs text-ink-subtle">Open</p>
              <p className="font-display text-xl font-bold text-ink">
                <AnimatedCount value={report.openDecisionsCount} />
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-subtle">Unclear</p>
              <p className="font-display text-xl font-bold text-ink">
                <AnimatedCount value={report.openItemsCount} />
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-subtle">Failed</p>
              <p className="font-display text-xl font-bold text-ink">
                <AnimatedCount value={report.failedQuotesCount} />
              </p>
            </div>
          </div>
        </div>
      </section>

      {report.rankedBlockers.length === 0 ? (
        <div className="card-minimal rounded-2xl p-8 text-center">
          <CheckCircle2
            className="mx-auto h-8 w-8 text-confirmed-text"
            aria-hidden="true"
          />
          <p className="mt-2.5 font-display text-sm font-semibold text-ink">
            No open blockers remain.
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            All 6 required decisions are confirmed with verified evidence.
          </p>
        </div>
      ) : (
        <section
          aria-labelledby="blockers-heading"
          className="card-minimal rounded-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <h3
                id="blockers-heading"
                className="font-display text-sm font-semibold text-ink"
              >
                Open decisions ranked by impact
              </h3>
              <p className="mt-0.5 text-xs text-ink-subtle">
                Resolve from #1 down to unblock work fastest.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenQuestions}
              className="btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-accent hover:bg-accent-soft"
            >
              View questions
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <ol className="divide-y divide-line">
            {report.rankedBlockers.map((blocker) => (
              <li key={blocker.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-accent">
                        #{blocker.rank}
                      </span>
                      <span className="text-sm font-semibold text-ink">
                        {blocker.title}
                      </span>
                      <StatusDot status={blocker.status} />
                    </div>

                    <p className="mt-1.5 text-xs font-medium text-ink-muted">
                      {blocker.blocksWork}
                    </p>
                    <p className="mt-1 text-xs text-ink-subtle">
                      Blocks: {blocker.blockedStages.join(", ")}
                    </p>

                    {blocker.quote && (
                      <button
                        type="button"
                        onClick={() => onHighlightBlocker(blocker)}
                        className="mt-2.5 block border-l-2 border-line-strong pl-3 text-left text-xs italic text-ink-muted hover:border-accent hover:text-accent"
                      >
                        “{blocker.quote}”
                      </button>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <SeverityLabel severity={blocker.severity} />
                    <span className="font-mono text-[11px] text-ink-subtle">
                      {blocker.blockingScore}/100
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
