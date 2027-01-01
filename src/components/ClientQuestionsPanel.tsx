"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import {
  formatQuestionsForCopy,
  type ClientQuestion,
  type QuestionPriority,
} from "@/lib/brief-builder";
import {
  buildClientEmailBody,
  buildClientEmailSubject,
  buildGmailComposeUrl,
  buildMailtoUrl,
  detectFirstEmail,
  sortQuestionsByPriority,
} from "@/lib/email-composer";

export interface ShareLinkResult {
  url: string | null;
  expiresAt: string | null;
  reused: boolean;
  error?: string;
}

interface ClientQuestionsPanelProps {
  questions: ClientQuestion[];
  projectTitle: string;
  originalRequest: string;
  activeShareUrl: string | null;
  activeShareExpiresAt: string | null;
  onEnsureShareLink: () => Promise<ShareLinkResult>;
  onHighlightQuote?: (question: ClientQuestion) => void;
}

function PriorityLabel({ priority }: { priority: QuestionPriority }) {
  const color =
    priority === "High"
      ? "text-missing-text"
      : priority === "Medium"
        ? "text-unclear-text"
        : "text-ink-subtle";
  return <span className={`text-[11px] font-semibold ${color}`}>{priority}</span>;
}

export function ClientQuestionsPanel({
  questions,
  projectTitle,
  originalRequest,
  activeShareUrl,
  activeShareExpiresAt,
  onEnsureShareLink,
  onHighlightQuote,
}: ClientQuestionsPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  // All questions are selected by default.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(questions.map((q) => q.id))
  );

  useEffect(() => {
    setSelectedIds(new Set(questions.map((q) => q.id)));
  }, [questions]);

  // Send-to-client preview panel state (client email lives ONLY in ephemeral memory).
  const [panelOpen, setPanelOpen] = useState(false);
  const [clientEmail, setClientEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [messageEdited, setMessageEdited] = useState(false);

  const [shareUrl, setShareUrl] = useState<string | null>(activeShareUrl);
  const [shareExpiresAt, setShareExpiresAt] = useState<string | null>(
    activeShareExpiresAt
  );
  const [shareReused, setShareReused] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const [copiedMessage, setCopiedMessage] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const orderedQuestions = useMemo(
    () => sortQuestionsByPriority(questions),
    [questions]
  );

  const selectedQuestions = useMemo(
    () => orderedQuestions.filter((q) => selectedIds.has(q.id)),
    [orderedQuestions, selectedIds]
  );

  // Keep local share URL synced when parent creates/rotates a link in Share tab.
  useEffect(() => {
    if (activeShareUrl) {
      setShareUrl(activeShareUrl);
      setShareExpiresAt(activeShareExpiresAt);
    }
  }, [activeShareUrl, activeShareExpiresAt]);

  // Keep preview message updated with selection/link changes unless user manually edited it.
  useEffect(() => {
    if (!panelOpen || messageEdited) return;
    setMessage(
      buildClientEmailBody({
        projectTitle,
        selectedQuestions,
        shareUrl,
      })
    );
  }, [panelOpen, messageEdited, projectTitle, selectedQuestions, shareUrl]);

  async function ensureLinkForPreview() {
    setShareLoading(true);
    setShareError(null);
    try {
      const result = await onEnsureShareLink();
      if (result.url) {
        setShareUrl(result.url);
        setShareExpiresAt(result.expiresAt);
        setShareReused(result.reused);
        setShareError(null);
      } else {
        setShareUrl(null);
        setShareExpiresAt(null);
        setShareReused(false);
        setShareError(
          result.error ??
            "Could not create a client answer link. You can still send the questions without it."
        );
      }
    } catch {
      setShareError(
        "Could not reach the server to create a client answer link. You can still send the questions without it."
      );
    } finally {
      setShareLoading(false);
    }
  }

  async function handleOpenSendPanel() {
    setActionNotice(null);
    setCopiedMessage(false);
    setMessageEdited(false);

    // Prefill client email strictly in the browser — never logged or persisted.
    setClientEmail((prev) => prev || detectFirstEmail(originalRequest));
    setSubject(buildClientEmailSubject(projectTitle));
    setMessage(
      buildClientEmailBody({
        projectTitle,
        selectedQuestions,
        shareUrl: activeShareUrl,
      })
    );
    setPanelOpen(true);

    if (activeShareUrl) {
      setShareUrl(activeShareUrl);
      setShareExpiresAt(activeShareExpiresAt);
      setShareReused(true);
      setShareError(null);
      return;
    }

    await ensureLinkForPreview();
  }

  function toggleQuestion(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === questions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(questions.map((q) => q.id)));
    }
  }

  async function copyOne(q: ClientQuestion) {
    const text = q.relatedQuote
      ? `${q.question}\nReference quote: "${q.relatedQuote}"`
      : q.question;
    await navigator.clipboard.writeText(text);
    setCopiedId(q.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function copyAll() {
    await navigator.clipboard.writeText(formatQuestionsForCopy(orderedQuestions));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  }

  async function handleCopyMessage() {
    await navigator.clipboard.writeText(message);
    setCopiedMessage(true);
    setActionNotice("Message copied to clipboard.");
    setTimeout(() => setCopiedMessage(false), 2000);
  }

  async function handleOpenMailto() {
    setActionNotice(null);
    const { url, tooLong } = buildMailtoUrl({
      to: clientEmail,
      subject,
      body: message,
    });

    if (tooLong) {
      try {
        await navigator.clipboard.writeText(message);
        setActionNotice(
          "This message is too long for a mailto link, so it was copied to your clipboard. Paste it into your email app after it opens."
        );
      } catch {
        setActionNotice(
          "This message is too long for a mailto link. Please click Copy message and paste it into your email app."
        );
      }
      const shortMailto = buildMailtoUrl({ to: clientEmail, subject, body: "" }).url;
      window.location.href = shortMailto;
      return;
    }

    window.location.href = url;
    setActionNotice(
      "Opening your email app. Nothing has been sent — review and press Send in your email app."
    );
  }

  async function handleOpenGmail() {
    setActionNotice(null);
    const { url, tooLong } = buildGmailComposeUrl({
      to: clientEmail,
      subject,
      body: message,
    });

    if (tooLong) {
      try {
        await navigator.clipboard.writeText(message);
        setActionNotice(
          "This message is too long for a Gmail compose URL, so it was copied to your clipboard. Paste it into Gmail after it opens."
        );
      } catch {
        setActionNotice(
          "This message is too long for a Gmail compose URL. Please click Copy message and paste it into Gmail."
        );
      }
      const shortGmail = buildGmailComposeUrl({ to: clientEmail, subject, body: "" }).url;
      window.open(shortGmail, "_blank", "noopener,noreferrer");
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
    setActionNotice(
      "Opened Gmail compose in a new tab. Nothing has been sent — review and press Send in Gmail."
    );
  }

  if (questions.length === 0) {
    return (
      <div className="animate-tab-in card-minimal rounded-2xl p-8 text-center">
        <CheckCircle2
          className="mx-auto h-8 w-8 text-confirmed-text"
          aria-hidden="true"
        />
        <p className="mt-2.5 font-display text-lg font-semibold text-ink">
          No open client questions.
        </p>
        <p className="mt-1 text-xs text-ink-subtle">
          Every required decision and item is confirmed.
        </p>
      </div>
    );
  }

  const allSelected = selectedIds.size === questions.length;

  return (
    <div className="animate-tab-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            Prioritised questions ({orderedQuestions.length})
          </h2>
          <p className="mt-0.5 text-xs text-ink-subtle">
            {selectedQuestions.length} of {orderedQuestions.length} selected for
            sending. Ordered by priority.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAll}
            className="btn-press inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
          >
            {allSelected ? "Clear all" : "Select all"}
          </button>
          <button
            type="button"
            onClick={copyAll}
            className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-confirmed-text" aria-hidden="true" />
                Copied all
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy all
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleOpenSendPanel}
            disabled={selectedQuestions.length === 0}
            className="btn-primary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send to client
          </button>
        </div>
      </div>

      {/* Send to client preview panel */}
      {panelOpen && (
        <section
          aria-labelledby="send-client-heading"
          className="animate-fade-up card-quiet rounded-2xl border-accent-border p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h3
                id="send-client-heading"
                className="font-display text-lg font-semibold text-ink"
              >
                Send questions to client
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Review before opening your email app. BriefReady never sends
                emails on your behalf or stores the client’s email address.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close send preview"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {/* Client email (browser-only state, never stored or logged) */}
            <div>
              <label
                htmlFor="send-client-email"
                className="block text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
              >
                Client email
              </label>
              <input
                id="send-client-email"
                type="email"
                autoComplete="off"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@company.com"
                className="mt-1.5 w-full rounded-xl border border-line bg-surface-inset px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent-violet focus:bg-surface"
              />
              <p className="mt-1 text-[11px] text-ink-subtle">
                Detected locally in your browser only — never logged or saved.
              </p>
            </div>

            {/* Client answer link status */}
            <div className="rounded-xl border border-line bg-surface-inset p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Link2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Client answer link
                </span>
                {shareLoading && (
                  <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Preparing link...
                  </span>
                )}
                {!shareLoading && shareUrl && (
                  <span className="text-[11px] font-medium text-confirmed-text">
                    {shareReused ? "Reusing active link" : "New expiring link ready"}
                  </span>
                )}
                {!shareLoading && shareError && (
                  <button
                    type="button"
                    onClick={ensureLinkForPreview}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Retry link
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-xs text-ink-muted">
                The client answer link covers{" "}
                <strong>only Unclear and Missing points</strong> — never the
                full original request.
              </p>

              {shareUrl && (
                <p className="mt-2 truncate font-mono text-[11px] text-accent">
                  {shareUrl}
                  {shareExpiresAt && (
                    <span className="ml-2 font-sans text-ink-subtle">
                      (expires {new Date(shareExpiresAt).toLocaleDateString()})
                    </span>
                  )}
                </p>
              )}

              {shareError && (
                <div
                  role="alert"
                  className="mt-2.5 flex items-start gap-2 rounded-lg border border-unclear-border bg-unclear-bg px-3 py-2 text-xs text-unclear-text"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {shareError} You can still send the selected questions
                    without a link.
                  </span>
                </div>
              )}
            </div>

            {/* Subject */}
            <div>
              <label
                htmlFor="send-client-subject"
                className="block text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
              >
                Subject
              </label>
              <input
                id="send-client-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-surface-inset px-3.5 py-2 text-sm text-ink focus:border-accent-violet focus:bg-surface"
              />
            </div>

            {/* Editable message */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="send-client-message"
                  className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
                >
                  Message ({selectedQuestions.length} selected)
                </label>
                {messageEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessageEdited(false);
                      setMessage(
                        buildClientEmailBody({
                          projectTitle,
                          selectedQuestions,
                          shareUrl,
                        })
                      );
                    }}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Reset from selection
                  </button>
                )}
              </div>
              <textarea
                id="send-client-message"
                rows={9}
                value={message}
                onChange={(e) => {
                  setMessageEdited(true);
                  setMessage(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-line bg-surface-inset px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-accent-violet focus:bg-surface"
              />
            </div>

            {actionNotice && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted"
              >
                {actionNotice}
              </p>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleOpenMailto}
                className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Open in email app
              </button>
              <button
                type="button"
                onClick={handleOpenGmail}
                className="btn-press inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-subtle"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open in Gmail
              </button>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="btn-press inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
              >
                {copiedMessage ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-confirmed-text"
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy message
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-ink-subtle">
              Nothing is sent automatically — you press Send in your own email
              app.
            </p>
          </div>
        </section>
      )}

      {/* Question list with checkboxes */}
      <ol className="card-minimal divide-y divide-line rounded-2xl">
        {orderedQuestions.map((q) => {
          const checked = selectedIds.has(q.id);
          return (
            <li key={q.id} className="px-5 py-4">
              <div className="flex items-start gap-3">
                <input
                  id={`select-${q.id}`}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleQuestion(q.id)}
                  aria-label={`Select question ${q.rank}: ${q.question}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-line-strong accent-accent"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-accent">
                      #{q.rank}
                    </span>
                    <PriorityLabel priority={q.priority} />
                    <span className="text-ink-subtle">&middot;</span>
                    <span className="text-ink-muted">{q.topic}</span>
                  </div>
                  <label
                    htmlFor={`select-${q.id}`}
                    className="mt-1.5 block cursor-pointer text-sm font-medium leading-snug text-ink"
                  >
                    {q.question}
                  </label>
                  <p className="mt-1 text-xs text-ink-subtle">{q.reason}</p>

                  {q.relatedQuote && (
                    <button
                      type="button"
                      onClick={() => onHighlightQuote?.(q)}
                      className="mt-2.5 block border-l-2 border-line-strong pl-3 text-left text-xs italic text-ink-muted hover:border-accent hover:text-accent"
                    >
                      “{q.relatedQuote}”
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => copyOne(q)}
                  className="btn-press inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  aria-label={`Copy question ${q.rank}`}
                >
                  {copiedId === q.id ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-confirmed-text"
                        aria-hidden="true"
                      />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
