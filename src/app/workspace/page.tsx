"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  Copy,
  Download,
  PanelLeft,
  Printer,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { RequestInput } from "@/components/RequestInput";
import { AnalysisSkeleton } from "@/components/AnalysisSkeleton";
import { ReadinessRing } from "@/components/ReadinessRing";
import { AnimatedCount } from "@/components/AnimatedCount";
import { SourcePanel, type ActiveHighlight } from "@/components/SourcePanel";
import { ReviewPanel } from "@/components/ReviewPanel";
import { BriefOutput } from "@/components/BriefOutput";
import {
  ClientQuestionsPanel,
  type ShareLinkResult,
} from "@/components/ClientQuestionsPanel";
import {
  ShareReviewPanel,
  type SavedSession,
} from "@/components/ShareReviewPanel";
import { ReadinessView } from "@/components/ReadinessView";
import {
  buildBriefDraft,
  buildClientQuestions,
  formatBriefMarkdown,
  type BriefDraft,
} from "@/lib/brief-builder";
import { buildReadinessReport } from "@/lib/readiness";
import {
  deleteLocalBrief,
  loadLocalBriefs,
  upsertLocalBrief,
  type LocalBriefEntry,
} from "@/lib/local-briefs";
import { SAMPLE_CLIENT_REQUEST } from "@/lib/sample";
import type { AnalysisResult } from "@/lib/types";

type WorkspaceTab = "review" | "brief" | "questions" | "share" | "readiness";

export default function WorkspacePage() {
  const [recentBriefs, setRecentBriefs] = useState<LocalBriefEntry[]>([]);
  const [activeLocalId, setActiveLocalId] = useState<string | null>(null);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  const [requestText, setRequestText] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [briefDraft, setBriefDraft] = useState<BriefDraft | null>(null);
  const [savedSession, setSavedSession] = useState<SavedSession | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("review");
  const [activeHighlight, setActiveHighlight] =
    useState<ActiveHighlight | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    setRecentBriefs(loadLocalBriefs());
  }, []);

  // Esc clears the active quote highlight.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && activeHighlight) {
        setActiveHighlight(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeHighlight]);

  const clientQuestions = useMemo(
    () => (analysis ? buildClientQuestions(analysis) : []),
    [analysis]
  );

  const readinessReport = useMemo(
    () => (analysis ? buildReadinessReport(analysis) : null),
    [analysis]
  );

  function persistLocal(nextAnalysis: AnalysisResult, nextDraft: BriefDraft, id?: string) {
    const report = buildReadinessReport(nextAnalysis);
    const localId = id ?? activeLocalId ?? `brief-${Date.now()}`;
    const updated = upsertLocalBrief({
      id: localId,
      title: nextDraft.projectTitle || nextAnalysis.projectTitle,
      score: report.score,
      updatedAt: new Date().toISOString(),
      analysis: nextAnalysis,
      briefDraft: nextDraft,
    });
    setActiveLocalId(localId);
    setRecentBriefs(updated);
  }

  async function handleAnalyse() {
    setError(null);
    setErrorCode(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: requestText }),
      });

      const payload = (await response.json()) as
        | AnalysisResult
        | { error?: string; code?: string };

      if (!response.ok) {
        const errPayload = payload as { error?: string; code?: string };
        setError(
          errPayload.error ??
            "Could not analyse the request. Please check your input and try again."
        );
        setErrorCode(errPayload.code ?? null);
        return;
      }

      const result = payload as AnalysisResult;
      const draft = buildBriefDraft(result);
      setAnalysis(result);
      setBriefDraft(draft);
      setSavedSession(null);
      setActiveTab("review");
      setActiveHighlight(null);
      persistLocal(result, draft, `brief-${Date.now()}`);
    } catch {
      setError(
        "Network error while contacting the server. Check your connection and try again."
      );
      setErrorCode("NETWORK_ERROR");
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setActiveLocalId(null);
    setAnalysis(null);
    setBriefDraft(null);
    setSavedSession(null);
    setActiveTab("review");
    setActiveHighlight(null);
    setError(null);
    setErrorCode(null);
  }

  function handleDownloadMarkdown() {
    if (!briefDraft) return;
    const md = formatBriefMarkdown(briefDraft);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = briefDraft.projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "briefready-brief"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyMarkdown() {
    if (!briefDraft) return;
    await navigator.clipboard.writeText(formatBriefMarkdown(briefDraft));
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 1800);
  }

  async function handleEnsureShareLink(): Promise<ShareLinkResult> {
    if (!analysis || !briefDraft) {
      return {
        url: null,
        expiresAt: null,
        reused: false,
        error: "No active brief to create a link for.",
      };
    }

    // Reuse active non-expired link if one already exists in this session.
    const isActive =
      savedSession?.shareUrl &&
      (!savedSession.expiresAt ||
        new Date(savedSession.expiresAt).getTime() > Date.now());
    if (isActive && savedSession?.shareUrl) {
      return {
        url: savedSession.shareUrl,
        expiresAt: savedSession.expiresAt,
        reused: true,
      };
    }

    // Otherwise reuse existing Share API endpoints.
    try {
      if (savedSession) {
        const res = await fetch(`/api/briefs/${savedSession.briefId}/share`, {
          method: "POST",
          headers: { "x-owner-token": savedSession.ownerToken },
        });
        const payload = (await res.json()) as {
          url?: string;
          expiresAt?: string;
          error?: string;
        };
        if (!res.ok || !payload.url) {
          return {
            url: null,
            expiresAt: null,
            reused: false,
            error: payload.error ?? "Could not create a client answer link.",
          };
        }
        setSavedSession({
          ...savedSession,
          shareUrl: payload.url,
          expiresAt: payload.expiresAt ?? null,
        });
        return {
          url: payload.url,
          expiresAt: payload.expiresAt ?? null,
          reused: false,
        };
      }

      const res = await fetch("/api/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis,
          briefDraft,
          questions: clientQuestions,
          createShareLink: true,
        }),
      });
      const payload = (await res.json()) as {
        briefId?: string;
        ownerToken?: string;
        shareLink?: { url: string; expiresAt: string } | null;
        error?: string;
      };
      if (!res.ok || !payload.briefId || !payload.ownerToken || !payload.shareLink?.url) {
        return {
          url: null,
          expiresAt: null,
          reused: false,
          error: payload.error ?? "Could not save brief to create a client answer link.",
        };
      }
      setSavedSession({
        briefId: payload.briefId,
        ownerToken: payload.ownerToken,
        shareUrl: payload.shareLink.url,
        expiresAt: payload.shareLink.expiresAt,
      });
      return {
        url: payload.shareLink.url,
        expiresAt: payload.shareLink.expiresAt,
        reused: false,
      };
    } catch {
      return {
        url: null,
        expiresAt: null,
        reused: false,
        error: "Network error while creating the client answer link.",
      };
    }
  }

  const tabs: ReadonlyArray<{ id: WorkspaceTab; label: string }> = [
    { id: "review", label: "Review" },
    { id: "brief", label: "Brief" },
    { id: "questions", label: `Questions (${clientQuestions.length})` },
    { id: "share", label: "Share" },
    { id: "readiness", label: "Readiness" },
  ];

  const lifecycleStage =
    readinessReport && readinessReport.score === 100
      ? "Ready to build"
      : savedSession
        ? "Clarifying"
        : "Draft";

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Slim workspace topbar */}
      <header className="no-print sticky top-0 z-30 h-14 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(true)}
              aria-label="Open recent briefs"
              className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink lg:hidden"
            >
              <PanelLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <BrandMark href="/" />

            <div className="hidden min-w-0 items-center gap-1.5 text-xs text-ink-subtle sm:flex">
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium text-ink-muted">
                {briefDraft ? briefDraft.projectTitle : "Workspace"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {briefDraft && (
              <div className="hidden items-center gap-1.5 md:flex">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
                >
                  {copiedMd ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-confirmed-text" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy .md
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print
                </button>
              </div>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-56px)]">
        <WorkspaceSidebar
          briefs={recentBriefs}
          activeId={activeLocalId}
          isOpenMobile={sidebarOpenMobile}
          onCloseMobile={() => setSidebarOpenMobile(false)}
          onNewBrief={handleReset}
          onSelectBrief={(entry) => {
            setActiveLocalId(entry.id);
            setAnalysis(entry.analysis);
            setBriefDraft(entry.briefDraft);
            setSavedSession(null);
            setActiveTab("review");
            setActiveHighlight(null);
            setError(null);
          }}
          onDeleteBrief={(id) => {
            const next = deleteLocalBrief(id);
            setRecentBriefs(next);
            if (activeLocalId === id) {
              handleReset();
            }
          }}
        />

        <main id="main-content" className="min-w-0 flex-1">
          {isLoading && !analysis ? (
            <AnalysisSkeleton />
          ) : !analysis || !briefDraft ? (
            <RequestInput
              value={requestText}
              onChange={(next) => {
                setRequestText(next);
                if (error) {
                  setError(null);
                  setErrorCode(null);
                }
              }}
              onTrySample={() => {
                setRequestText(SAMPLE_CLIENT_REQUEST);
                setError(null);
                setErrorCode(null);
              }}
              onAnalyse={handleAnalyse}
              isLoading={isLoading}
              error={error}
              errorCode={errorCode}
            />
          ) : (
            <div className="animate-fade-up mx-auto max-w-[1160px] px-4 py-6 sm:px-6 lg:px-8">
              {/* Top summary bar with lifecycle badge + readiness ring + dot counts */}
              <section
                aria-label="Analysis summary"
                className="card-minimal mb-6 rounded-2xl px-5 py-4 sm:px-6 sm:py-5"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <ReadinessRing
                      score={readinessReport?.score ?? 0}
                      size={64}
                      strokeWidth={5}
                      label="Readiness score"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-accent-border bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                          {lifecycleStage}
                        </span>
                        <span className="text-xs text-ink-subtle">
                          {readinessReport?.tier}
                        </span>
                      </div>
                      <h1 className="font-display mt-1 truncate text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        {briefDraft.projectTitle}
                      </h1>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--confirmed-dot)]"
                          aria-hidden="true"
                        />
                        Confirmed
                      </p>
                      <p className="font-display mt-0.5 text-2xl font-bold text-ink">
                        <AnimatedCount value={analysis.summary.confirmedCount} />
                      </p>
                    </div>
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--unclear-dot)]"
                          aria-hidden="true"
                        />
                        Unclear
                      </p>
                      <p className="font-display mt-0.5 text-2xl font-bold text-ink">
                        <AnimatedCount value={analysis.summary.unclearCount} />
                      </p>
                    </div>
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--missing-dot)]"
                          aria-hidden="true"
                        />
                        Missing
                      </p>
                      <p className="font-display mt-0.5 text-2xl font-bold text-ink">
                        <AnimatedCount value={analysis.summary.missingCount} />
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Two-column review workbench */}
              <div className="grid gap-6 lg:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.18fr)] lg:gap-8">
                <SourcePanel
                  analysis={analysis}
                  activeHighlight={activeHighlight}
                  onClearHighlight={() => setActiveHighlight(null)}
                />

                <div className="min-w-0">
                  <div
                    role="tablist"
                    aria-label="Workspace views"
                    className="no-print mb-6 flex gap-1 overflow-x-auto border-b border-line"
                  >
                    {tabs.map((tab) => {
                      const selected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative shrink-0 whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                            selected
                              ? "text-accent"
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          {tab.label}
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-0 left-0 right-0 h-0.5 bg-accent transition-opacity duration-200 ${
                              selected ? "opacity-100" : "opacity-0"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div role="tabpanel" key={activeTab}>
                    {activeTab === "review" && (
                      <ReviewPanel
                        analysis={analysis}
                        activeHighlightId={activeHighlight?.id ?? null}
                        onSelectHighlight={(highlight) =>
                          setActiveHighlight((prev) =>
                            prev?.id === highlight.id ? null : highlight
                          )
                        }
                      />
                    )}

                    {activeTab === "brief" && (
                      <BriefOutput
                        draft={briefDraft}
                        onChange={(nextDraft) => {
                          setBriefDraft(nextDraft);
                          persistLocal(analysis, nextDraft);
                        }}
                        onReset={() => {
                          const resetDraft = buildBriefDraft(analysis);
                          setBriefDraft(resetDraft);
                          persistLocal(analysis, resetDraft);
                        }}
                      />
                    )}

                    {activeTab === "questions" && (
                      <ClientQuestionsPanel
                        questions={clientQuestions}
                        projectTitle={briefDraft.projectTitle}
                        originalRequest={analysis.originalRequest}
                        activeShareUrl={savedSession?.shareUrl ?? null}
                        activeShareExpiresAt={savedSession?.expiresAt ?? null}
                        onEnsureShareLink={handleEnsureShareLink}
                        onHighlightQuote={(q) =>
                          setActiveHighlight({
                            id: q.id,
                            quote: q.relatedQuote,
                            status: "Unclear",
                            label: q.topic,
                            quoteVerified: Boolean(q.relatedQuote),
                          })
                        }
                      />
                    )}

                    {activeTab === "share" && (
                      <ShareReviewPanel
                        analysis={analysis}
                        briefDraft={briefDraft}
                        questions={clientQuestions}
                        session={savedSession}
                        onSessionChange={setSavedSession}
                        onApplyUpdates={(nextDraft, nextAnalysis) => {
                          setBriefDraft(nextDraft);
                          setAnalysis(nextAnalysis);
                          persistLocal(nextAnalysis, nextDraft);
                        }}
                      />
                    )}

                    {activeTab === "readiness" && readinessReport && (
                      <ReadinessView
                        report={readinessReport}
                        onHighlightBlocker={(blocker) =>
                          setActiveHighlight({
                            id: blocker.id,
                            quote: blocker.quote,
                            status: blocker.status,
                            label: blocker.title,
                            quoteVerified: Boolean(blocker.quote),
                          })
                        }
                        onOpenQuestions={() => setActiveTab("questions")}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
