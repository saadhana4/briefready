"use client";

import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "@/lib/schemas";
import { StatusDot } from "./StatusDot";

interface RequestInputProps {
  value: string;
  onChange: (value: string) => void;
  onTrySample: () => void;
  onAnalyse: () => void;
  isLoading: boolean;
  error: string | null;
  errorCode: string | null;
}

const EXAMPLE_ROWS = [
  {
    phrase: "“Home and Pricing pages”",
    status: "Confirmed" as const,
    underlineClass: "underline-confirmed",
    rowAnim: "animate-row-1",
  },
  {
    phrase: "“Modern design ASAP”",
    status: "Unclear" as const,
    underlineClass: "underline-unclear",
    rowAnim: "animate-row-2",
  },
  {
    phrase: "Budget",
    status: "Missing" as const,
    underlineClass: "underline-missing",
    rowAnim: "animate-row-3",
  },
];

export function RequestInput({
  value,
  onChange,
  onTrySample,
  onAnalyse,
  isLoading,
  error,
  errorCode,
}: RequestInputProps) {
  const length = value.length;
  const trimmedLength = value.trim().length;
  const isTooLong = length > MAX_REQUEST_LENGTH;
  const isTooShort = trimmedLength > 0 && trimmedLength < MIN_REQUEST_LENGTH;

  return (
    <section
      aria-labelledby="request-heading"
      className="animate-fade-up mx-auto max-w-[1040px] px-4 py-8 sm:px-6 lg:py-10"
    >
      <div className="grid w-full items-stretch gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
        {/* Left column: quiet step line, restrained headline, aligned 3-row Example card */}
        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-ink-subtle">
              Paste &middot; Verify &middot; Ask
            </p>

            <h1
              id="request-heading"
              className="font-display mt-3 text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-ink sm:text-[2.9rem]"
            >
              Stop guessing.{" "}
              <em className="block font-medium italic text-accent">
                Start building.
              </em>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              Turn a messy client message into a brief you can both agree on.
            </p>
          </div>

          <figure
            aria-labelledby="example-card-label"
            className="card-minimal rounded-2xl p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <span
                id="example-card-label"
                className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
              >
                Example
              </span>
              <span className="text-xs text-ink-subtle">
                Illustrative only
              </span>
            </div>

            <ul className="divide-y divide-line">
              {EXAMPLE_ROWS.map((row) => (
                <li
                  key={row.phrase}
                  className={`${row.rowAnim} flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1`}
                >
                  <span
                    className={`${row.underlineClass} text-sm font-medium text-ink`}
                  >
                    {row.phrase}
                  </span>
                  <StatusDot status={row.status} />
                </li>
              ))}
            </ul>
          </figure>
        </div>

        {/* Right column: aligned top & bottom, shorter textarea, Analyse bottom right */}
        <div
          className={`card-quiet flex min-w-0 flex-col rounded-2xl p-6 ${
            isLoading ? "scan-surface" : ""
          }`}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <label
              htmlFor="client-request-input"
              className="text-sm font-semibold text-ink"
            >
              Client project request
            </label>
            <button
              type="button"
              onClick={onTrySample}
              disabled={isLoading}
              className="btn-press rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft disabled:opacity-50"
            >
              Try a sample
            </button>
          </div>

          <textarea
            id="client-request-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                if (!isLoading && trimmedLength > 0 && !isTooLong) {
                  onAnalyse();
                }
              }
            }}
            disabled={isLoading}
            maxLength={MAX_REQUEST_LENGTH + 500}
            placeholder="Paste an email, Slack message, or project notes..."
            aria-describedby="request-help request-error"
            aria-invalid={Boolean(error) || isTooLong}
            className="min-h-[210px] w-full flex-1 resize-none rounded-xl border border-line bg-surface-inset px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent-violet focus:bg-surface sm:min-h-[248px]"
          />

          <div
            id="request-help"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              Emails &amp; phones masked first
            </span>
            <span
              className={
                isTooLong
                  ? "font-semibold text-missing-text"
                  : isTooShort
                    ? "font-medium text-unclear-text"
                    : "font-mono text-[11px]"
              }
            >
              {length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}
            </span>
          </div>

          {error && (
            <div
              id="request-error"
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-missing-border bg-missing-bg px-3.5 py-2.5 text-xs leading-relaxed text-missing-text"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold">{error}</p>
                {errorCode === "MISSING_CONFIG" && (
                  <p className="mt-1 opacity-90">
                    Copy <code className="font-mono">.env.example</code> to{" "}
                    <code className="font-mono">.env.local</code>, add{" "}
                    <code className="font-mono">GEMINI_API_KEY</code> and{" "}
                    <code className="font-mono">GEMINI_MODEL</code>, then
                    restart.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <span>Checks 6 decisions</span>
              <span className="hidden text-line-strong sm:inline">&middot;</span>
              <kbd className="hidden rounded border border-line-strong bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline">
                Ctrl + Enter
              </kbd>
            </p>
            <button
              type="button"
              onClick={onAnalyse}
              disabled={isLoading || trimmedLength === 0 || isTooLong}
              className="btn-primary inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isLoading ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Analysing</span>
                </>
              ) : (
                <span>Analyse</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
