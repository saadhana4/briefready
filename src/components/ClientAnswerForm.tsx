"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Send,
} from "lucide-react";
import type { ClientLinkView } from "@/lib/db";
import { SOMETHING_ELSE_VALUE } from "@/lib/answer-diff";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

interface ClientAnswerFormProps {
  token: string;
}

interface DraftResponse {
  selectedMeaning: string;
  customAnswer: string;
}

function isQuestionAnswered(
  q: ClientLinkView["questions"][number],
  entry: DraftResponse | undefined
): boolean {
  if (!entry) return false;
  if (q.possibleMeanings.length >= 2) {
    if (!entry.selectedMeaning.trim()) return false;
    if (entry.selectedMeaning === SOMETHING_ELSE_VALUE) {
      return entry.customAnswer.trim().length > 0;
    }
    return true;
  }
  return entry.customAnswer.trim().length > 0;
}

export function ClientAnswerForm({ token }: ClientAnswerFormProps) {
  const [view, setView] = useState<ClientLinkView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, DraftResponse>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/client/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const payload = (await res.json()) as ClientLinkView & { error?: string };
        if (!res.ok) {
          if (active) setError(payload.error ?? "Could not load questions.");
          return;
        }
        if (active) {
          setView(payload);
          setSubmitted(payload.alreadySubmitted);
          setCurrentIndex(0);
          // Initialize every question completely unselected (nothing preselected).
          const initial: Record<string, DraftResponse> = {};
          for (const q of payload.questions) {
            initial[q.id] = { selectedMeaning: "", customAnswer: "" };
          }
          setResponses(initial);
        }
      } catch {
        if (active) {
          setError("Network error while loading your questions. Please refresh.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const totalQuestions = view?.questions.length ?? 0;

  const answeredCount = useMemo(() => {
    if (!view) return 0;
    return view.questions.filter((q) => isQuestionAnswered(q, responses[q.id]))
      .length;
  }, [view, responses]);

  const progressPct =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const currentQuestion = view?.questions[currentIndex] ?? null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!view) return;
    setSubmitError(null);
    setSubmitting(true);

    const answers = view.questions
      .map((q) => {
        const entry = responses[q.id];
        if (!entry) return null;
        const selected = entry.selectedMeaning.trim() || null;
        const custom = entry.customAnswer.trim() || null;
        if (!selected && !custom) return null;
        return {
          questionId: q.id,
          selectedMeaning: selected,
          customAnswer: custom,
        };
      })
      .filter((a): a is NonNullable<typeof a> => a !== null);

    try {
      const res = await fetch(`/api/client/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const payload = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setSubmitError(
          payload.error ?? "Could not submit your answers. Please check your entries."
        );
        return;
      }
      setSubmitted(true);
    } catch {
      setSubmitError("Network error while sending your answers. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandMark href="/" />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        {loading && (
          <div
            aria-busy="true"
            aria-label="Loading clarification questions"
            className="space-y-4"
          >
            <div className="skeleton-bar h-2 w-full rounded-full" />
            <div className="card-minimal scan-surface space-y-4 rounded-2xl p-6">
              <div className="skeleton-bar h-3.5 w-24" />
              <div className="skeleton-bar h-6 w-11/12" />
              <div className="skeleton-bar h-12 w-full rounded-xl" />
              <div className="skeleton-bar h-12 w-full rounded-xl" />
              <div className="skeleton-bar h-12 w-full rounded-xl" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="card-minimal rounded-2xl border-missing-border bg-missing-bg p-6"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-missing-text"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-display text-lg font-bold text-missing-text">
                  Link unavailable
                </h1>
                <p className="mt-1 text-sm text-missing-text/90">{error}</p>
              </div>
            </div>
          </div>
        )}

        {!loading && view && submitted && (
          <div className="animate-fade-up card-minimal rounded-2xl p-8 text-center">
            <CheckCircle2
              className="mx-auto h-10 w-10 text-confirmed-text"
              aria-hidden="true"
            />
            <h1 className="mt-4 font-display text-xl font-bold text-ink">
              Answers sent
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              The project owner will review your clarifications for{" "}
              <strong className="text-ink">{view.projectTitle}</strong> before
              updating the brief.
            </p>
          </div>
        )}

        {!loading && view && !submitted && totalQuestions === 0 && (
          <div className="card-minimal rounded-2xl p-8 text-center">
            <CheckCircle2
              className="mx-auto h-9 w-9 text-confirmed-text"
              aria-hidden="true"
            />
            <h1 className="mt-3 font-display text-lg font-bold text-ink">
              Nothing left to clarify
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              No open questions remain for {view.projectTitle}.
            </p>
          </div>
        )}

        {!loading && view && !submitted && currentQuestion && (
          <form onSubmit={handleSubmit} className="animate-fade-up space-y-6">
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <h1 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
                  {view.projectTitle}
                </h1>
                <span className="shrink-0 font-mono text-xs text-ink-subtle">
                  {currentIndex + 1} / {totalQuestions}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-ink-subtle">
                <span>
                  {answeredCount} of {totalQuestions} answered
                </span>
                <span className="font-mono text-accent">{progressPct}%</span>
              </div>
              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Clarification progress"
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {(() => {
              const q = currentQuestion;
              const entry = responses[q.id] ?? {
                selectedMeaning: "",
                customAnswer: "",
              };
              const hasChoices = q.possibleMeanings.length >= 2;

              return (
                <fieldset
                  key={q.id}
                  className="animate-tab-in card-quiet rounded-2xl p-6"
                >
                  <legend className="sr-only">{q.question}</legend>

                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    {q.topic}
                  </p>

                  <p className="mt-2 font-display text-lg font-bold leading-snug tracking-tight text-ink sm:text-xl">
                    {q.question}
                  </p>

                  {q.relatedQuote && (
                    <blockquote className="mt-4 border-l-2 border-line-strong pl-3.5 text-sm italic leading-relaxed text-ink-muted">
                      “{q.relatedQuote}”
                    </blockquote>
                  )}

                  {hasChoices ? (
                    <div className="mt-6 space-y-2">
                      {q.possibleMeanings.map((meaning, idx) => {
                        const radioId = `${q.id}-opt-${idx}`;
                        const checked = entry.selectedMeaning === meaning;
                        return (
                          <label
                            key={radioId}
                            htmlFor={radioId}
                            className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                              checked
                                ? "border-accent-violet bg-accent-soft text-ink"
                                : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-subtle/70"
                            }`}
                          >
                            <input
                              id={radioId}
                              type="radio"
                              name={q.id}
                              value={meaning}
                              checked={checked}
                              onChange={() =>
                                setResponses((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    ...prev[q.id],
                                    selectedMeaning: meaning,
                                  },
                                }))
                              }
                              className="h-4 w-4 shrink-0 accent-accent"
                            />
                            <span className="leading-snug">{meaning}</span>
                          </label>
                        );
                      })}

                      <label
                        htmlFor={`${q.id}-other`}
                        className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                          entry.selectedMeaning === SOMETHING_ELSE_VALUE
                            ? "border-accent-violet bg-accent-soft text-ink"
                            : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-subtle/70"
                        }`}
                      >
                        <input
                          id={`${q.id}-other`}
                          type="radio"
                          name={q.id}
                          value={SOMETHING_ELSE_VALUE}
                          checked={entry.selectedMeaning === SOMETHING_ELSE_VALUE}
                          onChange={() =>
                            setResponses((prev) => ({
                              ...prev,
                              [q.id]: {
                                ...prev[q.id],
                                selectedMeaning: SOMETHING_ELSE_VALUE,
                              },
                            }))
                          }
                          className="h-4 w-4 shrink-0 accent-accent"
                        />
                        <span>Something else</span>
                      </label>

                      {entry.selectedMeaning === SOMETHING_ELSE_VALUE && (
                        <textarea
                          rows={3}
                          value={entry.customAnswer}
                          onChange={(e) =>
                            setResponses((prev) => ({
                              ...prev,
                              [q.id]: {
                                ...prev[q.id],
                                customAnswer: e.target.value,
                              },
                            }))
                          }
                          placeholder="Describe what you meant..."
                          aria-label={`Custom answer for ${q.topic}`}
                          className="mt-2 w-full rounded-xl border border-line bg-surface-subtle/60 px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent-violet focus:bg-surface"
                        />
                      )}
                    </div>
                  ) : (
                    <textarea
                      rows={4}
                      value={entry.customAnswer}
                      onChange={(e) =>
                        setResponses((prev) => ({
                          ...prev,
                          [q.id]: {
                            selectedMeaning: "",
                            customAnswer: e.target.value,
                          },
                        }))
                      }
                      placeholder="Write your answer..."
                      aria-label={`Answer for ${q.topic}`}
                      className="mt-6 w-full rounded-xl border border-line bg-surface-subtle/60 px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent-violet focus:bg-surface"
                    />
                  )}
                </fieldset>
              );
            })()}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-missing-border bg-missing-bg px-4 py-3 text-sm text-missing-text"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="btn-press inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink-muted hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>

              {currentIndex < totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      Math.min(totalQuestions - 1, prev + 1)
                    )
                  }
                  className="btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
                >
                  Next
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || answeredCount === 0}
                  className="btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Sending
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Send answers
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="text-center text-xs text-ink-subtle">
              Link expires {new Date(view.expiresAt).toLocaleDateString()} &middot;
              No login required
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
