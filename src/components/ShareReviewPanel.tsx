"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import type { BriefDraft, ClientQuestion } from "@/lib/brief-builder";
import {
  computeAnswerDiff,
  formatClientAnswerText,
  type AnswerChangeDiff,
  type StoredClientAnswer,
} from "@/lib/answer-diff";

export interface SavedSession {
  briefId: string;
  ownerToken: string;
  shareUrl: string | null;
  expiresAt: string | null;
}

interface ShareReviewPanelProps {
  analysis: AnalysisResult;
  briefDraft: BriefDraft;
  questions: ClientQuestion[];
  session: SavedSession | null;
  onSessionChange: (next: SavedSession) => void;
  onApplyUpdates: (nextDraft: BriefDraft, nextAnalysis: AnalysisResult) => void;
}

export function ShareReviewPanel({
  analysis,
  briefDraft,
  questions,
  session,
  onSessionChange,
  onApplyUpdates,
}: ShareReviewPanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOwner, setCopiedOwner] = useState(false);
  const [answers, setAnswers] = useState<StoredClientAnswer[]>([]);
  const [decisions, setDecisions] = useState<Record<string, "accept" | "reject">>({});
  const [lastChanges, setLastChanges] = useState<AnswerChangeDiff[]>([]);

  const questionMap = new Map(questions.map((q) => [q.id, q]));

  async function handleSaveAndCreateLink() {
    setBusy(true);
    setError(null);
    setErrorCode(null);
    try {
      const res = await fetch("/api/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis,
          briefDraft,
          questions,
          createShareLink: true,
        }),
      });
      const payload = (await res.json()) as {
        briefId?: string;
        ownerToken?: string;
        shareLink?: { url: string; expiresAt: string } | null;
        error?: string;
        code?: string;
      };

      if (!res.ok || !payload.briefId || !payload.ownerToken) {
        setError(payload.error ?? "Could not save brief.");
        setErrorCode(payload.code ?? null);
        return;
      }

      onSessionChange({
        briefId: payload.briefId,
        ownerToken: payload.ownerToken,
        shareUrl: payload.shareLink?.url ?? null,
        expiresAt: payload.shareLink?.expiresAt ?? null,
      });
    } catch {
      setError("Network error while saving brief to the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRotateLink() {
    if (!session) return;
    setBusy(true);
    setError(null);
    setErrorCode(null);
    try {
      const res = await fetch(`/api/briefs/${session.briefId}/share`, {
        method: "POST",
        headers: { "x-owner-token": session.ownerToken },
      });
      const payload = (await res.json()) as {
        url?: string;
        expiresAt?: string;
        error?: string;
        code?: string;
      };
      if (!res.ok || !payload.url) {
        setError(payload.error ?? "Could not rotate client link.");
        setErrorCode(payload.code ?? null);
        return;
      }
      onSessionChange({
        ...session,
        shareUrl: payload.url,
        expiresAt: payload.expiresAt ?? null,
      });
    } catch {
      setError("Network error rotating client link.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRefreshAnswers() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/briefs/${session.briefId}`, {
        headers: { "x-owner-token": session.ownerToken },
        cache: "no-store",
      });
      const payload = (await res.json()) as {
        answers?: StoredClientAnswer[];
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        setError(payload.error ?? "Could not fetch client answers.");
        setErrorCode(payload.code ?? null);
        return;
      }
      setAnswers(payload.answers ?? []);
    } catch {
      setError("Network error loading client answers.");
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyReview() {
    if (!session) return;
    const decisionList = Object.entries(decisions).map(([answerId, action]) => ({
      answerId,
      action,
    }));
    if (decisionList.length === 0) return;

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/briefs/${session.briefId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-owner-token": session.ownerToken,
        },
        body: JSON.stringify({ decisions: decisionList }),
      });
      const payload = (await res.json()) as {
        briefDraft?: BriefDraft;
        analysis?: AnalysisResult;
        answers?: StoredClientAnswer[];
        changes?: AnswerChangeDiff[];
        error?: string;
      };
      if (!res.ok || !payload.briefDraft || !payload.analysis) {
        setError(payload.error ?? "Could not apply answer review.");
        return;
      }
      onApplyUpdates(payload.briefDraft, payload.analysis);
      setAnswers(payload.answers ?? []);
      setLastChanges(payload.changes ?? []);
      setDecisions({});
    } catch {
      setError("Network error applying review decisions.");
    } finally {
      setBusy(false);
    }
  }

  const pendingAnswers = answers.filter((a) => a.status === "pending");

  return (
    <div className="animate-tab-in space-y-6">
      <section className="card-minimal rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <Link2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-sm font-semibold text-ink">
              Client answer link
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Create an unguessable, expiring link with no login. Your client
              sees <strong>only</strong> open questions and related quotes — and
              answers never update the brief until you approve them.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-missing-border bg-missing-bg px-4 py-3 text-xs leading-relaxed text-missing-text"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-semibold">{error}</p>
              {errorCode === "MISSING_DB_CONFIG" && (
                <p className="mt-1 opacity-90">
                  Run <code className="font-mono">supabase/schema.sql</code> in
                  Supabase, then set{" "}
                  <code className="font-mono">SUPABASE_URL</code> and{" "}
                  <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
                  in <code className="font-mono">.env.local</code>.
                </p>
              )}
            </div>
          </div>
        )}

        {!session ? (
          <div className="mt-5">
            <button
              type="button"
              onClick={handleSaveAndCreateLink}
              disabled={busy || questions.length === 0}
              className="btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-45"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Link2 className="h-4 w-4" aria-hidden="true" />
              )}
              Save brief &amp; create link
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Client share link
                </span>
                {session.expiresAt && (
                  <span className="text-xs text-ink-subtle">
                    Expires {new Date(session.expiresAt).toLocaleString()}
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="text"
                  readOnly
                  value={session.shareUrl ?? ""}
                  aria-label="Client share link URL"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-surface-subtle px-3 py-2 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!session.shareUrl) return;
                    await navigator.clipboard.writeText(session.shareUrl);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 1800);
                  }}
                  className="btn-primary inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRotateLink}
                  disabled={busy}
                  className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink-muted hover:text-ink disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Rotate
                </button>
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Separate owner secret token
              </div>
              <p className="mt-0.5 text-xs text-ink-subtle">
                Stored hashed server-side; never included in the client link.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="password"
                  readOnly
                  value={session.ownerToken}
                  aria-label="Owner secret token"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-surface-subtle px-3 py-2 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(session.ownerToken);
                    setCopiedOwner(true);
                    setTimeout(() => setCopiedOwner(false), 1800);
                  }}
                  className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  {copiedOwner ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy token
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {session && (
        <section className="card-minimal rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-ink">
                Review client answers ({pendingAnswers.length} pending)
              </h3>
              <p className="mt-0.5 text-xs text-ink-subtle">
                Preview every change before updating your brief.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshAnswers}
              disabled={busy}
              className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-accent hover:bg-accent-soft disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Check answers
            </button>
          </div>

          {pendingAnswers.length === 0 ? (
            <p className="mt-4 text-xs text-ink-subtle">
              No pending responses yet. Share the link above, then check back.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-line">
              {pendingAnswers.map((answer) => {
                const question = questionMap.get(answer.questionId);
                const diff = computeAnswerDiff(briefDraft, question, answer);
                const chosen = decisions[answer.id];

                return (
                  <div key={answer.id} className="py-4 first:pt-2 last:pb-2">
                    <p className="text-xs font-medium text-ink-subtle">
                      {question?.topic ?? answer.questionId}
                    </p>
                    <p className="mt-1 text-sm font-medium text-ink">
                      “{formatClientAnswerText(answer)}”
                    </p>

                    <div className="mt-3 grid gap-2 rounded-xl bg-surface-subtle p-3 text-xs sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                          Before
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-ink-muted">
                          {diff.before}
                        </p>
                      </div>
                      <ArrowRight
                        className="hidden h-3.5 w-3.5 text-ink-subtle sm:block"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-confirmed-text">
                          After
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap font-medium text-ink">
                          {diff.after}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-pressed={chosen === "accept"}
                        onClick={() =>
                          setDecisions((prev) => ({
                            ...prev,
                            [answer.id]: "accept",
                          }))
                        }
                        className={`btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          chosen === "accept"
                            ? "border-confirmed-border bg-confirmed-bg text-confirmed-text"
                            : "border-line text-ink-muted hover:text-confirmed-text"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Accept
                      </button>
                      <button
                        type="button"
                        aria-pressed={chosen === "reject"}
                        onClick={() =>
                          setDecisions((prev) => ({
                            ...prev,
                            [answer.id]: "reject",
                          }))
                        }
                        className={`btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          chosen === "reject"
                            ? "border-missing-border bg-missing-bg text-missing-text"
                            : "border-line text-ink-muted hover:text-missing-text"
                        }`}
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-4">
                <button
                  type="button"
                  onClick={handleApplyReview}
                  disabled={busy || Object.keys(decisions).length === 0}
                  className="btn-primary inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold disabled:opacity-45"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Apply reviewed ({Object.keys(decisions).length})
                </button>
              </div>
            </div>
          )}

          {lastChanges.length > 0 && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="text-xs font-semibold text-confirmed-text">
                Updated ({lastChanges.length} change
                {lastChanges.length === 1 ? "" : "s"} applied):
              </p>
              <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                {lastChanges.map((change) => (
                  <li key={change.answerId}>
                    <strong className="text-ink">{change.fieldLabel}:</strong>{" "}
                    <span className="line-through">{change.before}</span> →{" "}
                    <span className="font-medium text-ink">{change.after}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
