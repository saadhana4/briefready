"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Eye, EyeOff, ShieldCheck, X } from "lucide-react";
import { findQuoteSpan } from "@/lib/labelling";
import type { AnalysisResult, VerificationStatus } from "@/lib/types";

export interface ActiveHighlight {
  id: string;
  quote: string | null;
  status: VerificationStatus;
  label: string;
  quoteVerified: boolean;
}

interface SourcePanelProps {
  analysis: AnalysisResult;
  activeHighlight: ActiveHighlight | null;
  onClearHighlight: () => void;
}

export function SourcePanel({
  analysis,
  activeHighlight,
  onClearHighlight,
}: SourcePanelProps) {
  const [showMasked, setShowMasked] = useState(false);
  const markRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const totalMasked =
    analysis.masking.emailCount + analysis.masking.phoneCount;

  const quoteInOriginal = useMemo(
    () =>
      activeHighlight?.quote
        ? findQuoteSpan(activeHighlight.quote, analysis.originalRequest)
        : null,
    [activeHighlight, analysis.originalRequest]
  );

  const quoteInMasked = useMemo(
    () =>
      activeHighlight?.quote
        ? findQuoteSpan(activeHighlight.quote, analysis.maskedRequest)
        : null,
    [activeHighlight, analysis.maskedRequest]
  );

  useEffect(() => {
    if (!activeHighlight?.quote) return;
    if (!quoteInOriginal && quoteInMasked && !showMasked) {
      setShowMasked(true);
    }
  }, [activeHighlight, quoteInOriginal, quoteInMasked, showMasked]);

  const textToDisplay = showMasked
    ? analysis.maskedRequest
    : analysis.originalRequest;

  const span = useMemo(() => {
    if (!activeHighlight?.quote) return null;
    return findQuoteSpan(activeHighlight.quote, textToDisplay);
  }, [activeHighlight, textToDisplay]);

  useEffect(() => {
    if (span && markRef.current && scrollRef.current) {
      const container = scrollRef.current;
      const mark = markRef.current;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const markRect = mark.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const targetTop =
        container.scrollTop +
        (markRect.top - containerRect.top) -
        container.clientHeight / 2 +
        markRect.height / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }, [span, activeHighlight?.id]);

  const highlightFailed = Boolean(
    activeHighlight &&
      activeHighlight.quote &&
      !quoteInOriginal &&
      !quoteInMasked
  );

  const highlightClass =
    activeHighlight?.status === "Confirmed"
      ? "quote-highlight quote-highlight-confirmed"
      : activeHighlight?.status === "Missing"
        ? "quote-highlight quote-highlight-missing"
        : "quote-highlight quote-highlight-unclear";

  return (
    <aside
      aria-labelledby="source-request-heading"
      className="card-minimal flex flex-col overflow-hidden rounded-2xl lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2
            id="source-request-heading"
            className="font-display text-sm font-semibold text-ink"
          >
            Original request
          </h2>
          <p className="mt-0.5 text-xs text-ink-subtle">
            {totalMasked > 0
              ? `${analysis.masking.emailCount} email & ${analysis.masking.phoneCount} phone masked`
              : "Click any item to highlight its quote"}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {activeHighlight && (
            <button
              type="button"
              onClick={onClearHighlight}
              className="btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
              aria-label="Clear quote highlight"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
          {totalMasked > 0 && (
            <button
              type="button"
              onClick={() => setShowMasked((prev) => !prev)}
              className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-accent hover:bg-accent-soft"
            >
              {showMasked ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Original
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Masked
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {activeHighlight && (
        <div
          aria-live="polite"
          className={`flex items-start gap-2 border-b border-line px-5 py-2.5 text-xs ${
            highlightFailed
              ? "bg-missing-bg text-missing-text"
              : span
                ? "bg-accent-soft text-accent"
                : "bg-surface-subtle text-ink-muted"
          }`}
        >
          {highlightFailed ? (
            <>
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Quote for <strong>{activeHighlight.label}</strong> was not found
                verbatim.
              </span>
            </>
          ) : span ? (
            <span>
              Highlighting <strong>{activeHighlight.label}</strong>
              {showMasked && !quoteInOriginal ? " (masked copy)" : ""}.
            </span>
          ) : (
            <span>
              No quote attached to <strong>{activeHighlight.label}</strong>.
            </span>
          )}
        </div>
      )}

      {totalMasked > 0 && !activeHighlight && (
        <div className="flex items-center gap-2 border-b border-line bg-surface-subtle/60 px-5 py-2 text-xs text-ink-subtle">
          <ShieldCheck
            className="h-3.5 w-3.5 shrink-0 text-accent"
            aria-hidden="true"
          />
          <span>
            {showMasked
              ? "Showing sanitized copy sent to Gemini."
              : "Contact details were masked before AI analysis."}
          </span>
        </div>
      )}

      <div ref={scrollRef} className="overflow-y-auto px-5 py-5">
        <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-[1.75] text-ink">
          {span ? (
            <>
              {textToDisplay.slice(0, span.start)}
              <mark ref={markRef} className={highlightClass}>
                {textToDisplay.slice(span.start, span.end)}
              </mark>
              {textToDisplay.slice(span.end)}
            </>
          ) : (
            textToDisplay
          )}
        </pre>
      </div>
    </aside>
  );
}
