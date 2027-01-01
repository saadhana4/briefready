"use client";

import { FileText, Plus, Trash2, X } from "lucide-react";
import type { LocalBriefEntry } from "@/lib/local-briefs";

interface WorkspaceSidebarProps {
  briefs: LocalBriefEntry[];
  activeId: string | null;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onNewBrief: () => void;
  onSelectBrief: (entry: LocalBriefEntry) => void;
  onDeleteBrief: (id: string) => void;
}

export function WorkspaceSidebar({
  briefs,
  activeId,
  isOpenMobile,
  onCloseMobile,
  onNewBrief,
  onSelectBrief,
  onDeleteBrief,
}: WorkspaceSidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-4">
        <button
          type="button"
          onClick={() => {
            onNewBrief();
            onCloseMobile();
          }}
          className="btn-primary flex h-9 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New brief
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
          Recent briefs ({briefs.length})
        </p>

        {briefs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-inset px-3 py-5 text-center">
            <FileText
              className="mx-auto h-5 w-5 text-ink-subtle"
              aria-hidden="true"
            />
            <p className="mt-2 text-xs font-medium text-ink-muted">
              No saved briefs yet
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
              Analysed briefs stay saved privately in this browser.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {briefs.map((entry) => {
              const active = entry.id === activeId;
              return (
                <li
                  key={entry.id}
                  className={`group flex items-center gap-1 rounded-lg transition ${
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectBrief(entry);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 px-2.5 py-2 text-left"
                  >
                    <p className="truncate text-xs font-semibold">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-subtle">
                      {entry.score}% ready &middot;{" "}
                      {new Date(entry.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBrief(entry.id)}
                    aria-label={`Delete saved brief: ${entry.title}`}
                    className="mr-1 rounded-md p-1.5 text-ink-subtle opacity-60 transition hover:bg-missing-bg hover:text-missing-text hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-ink-subtle">
        Saved locally in your browser. Zero mock data.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop pinned sidebar */}
      <aside
        aria-label="Recent briefs"
        className="no-print hidden w-60 shrink-0 border-r border-line bg-surface lg:block"
      >
        <div className="sticky top-14 h-[calc(100vh-56px)]">{sidebarBody}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close briefs sidebar"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Recent briefs drawer"
            className="fixed bottom-0 left-0 top-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl"
          >
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <span className="font-display text-sm font-bold text-ink">
                Briefs
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{sidebarBody}</div>
          </aside>
        </div>
      )}
    </>
  );
}
