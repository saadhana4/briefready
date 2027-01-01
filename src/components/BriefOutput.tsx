"use client";

import { useState } from "react";
import { Check, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  formatBriefMarkdown,
  TBC_LABEL,
  type BriefDraft,
} from "@/lib/brief-builder";

interface BriefOutputProps {
  draft: BriefDraft;
  onChange: (next: BriefDraft) => void;
  onReset: () => void;
}

function isTbc(value: string): boolean {
  return value.trim().toLowerCase() === TBC_LABEL.toLowerCase();
}

export function BriefOutput({ draft, onChange, onReset }: BriefOutputProps) {
  const [copied, setCopied] = useState(false);
  const [newDeliverable, setNewDeliverable] = useState("");

  async function handleCopyMarkdown() {
    const markdown = formatBriefMarkdown(draft);
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function updateField<K extends keyof BriefDraft>(
    key: K,
    value: BriefDraft[K]
  ) {
    onChange({ ...draft, [key]: value });
  }

  function addDeliverable() {
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    onChange({
      ...draft,
      deliverables: [
        ...draft.deliverables,
        {
          id: `custom-${Date.now()}`,
          label: trimmed,
          confirmed: true,
          done: false,
          sourceQuote: null,
        },
      ],
    });
    setNewDeliverable("");
  }

  const textFields: Array<{
    key:
      | "pagesScope"
      | "contentProvider"
      | "deadline"
      | "budget"
      | "definitionOfDone"
      | "features"
      | "constraints"
      | "dates"
      | "responsibilities";
    label: string;
    rows: number;
  }> = [
    { key: "pagesScope", label: "Pages / scope", rows: 2 },
    { key: "features", label: "Confirmed features", rows: 3 },
    { key: "contentProvider", label: "Content provider", rows: 2 },
    { key: "deadline", label: "Deadline", rows: 2 },
    { key: "budget", label: "Budget", rows: 2 },
    { key: "definitionOfDone", label: "Definition of done", rows: 2 },
    { key: "constraints", label: "Constraints", rows: 3 },
    { key: "dates", label: "Dates & milestones", rows: 2 },
    { key: "responsibilities", label: "Responsibilities", rows: 2 },
  ];

  return (
    <div className="animate-tab-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            Editable confirmed brief
          </h2>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Uses only Confirmed items. Everything else reads “{TBC_LABEL}”.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="btn-primary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Markdown
              </>
            )}
          </button>
        </div>
      </div>

      <section
        aria-label="Brief fields"
        className="card-minimal space-y-4 rounded-2xl p-6"
      >
        <div>
          <label
            htmlFor="brief-title"
            className="block text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
          >
            Project title
          </label>
          <input
            id="brief-title"
            type="text"
            value={draft.projectTitle}
            onChange={(e) => updateField("projectTitle", e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2 text-sm font-semibold text-ink focus:border-accent-violet focus:bg-surface"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {textFields.map((field) => {
            const value = draft[field.key];
            const tbc = isTbc(value);
            return (
              <div
                key={field.key}
                className={field.rows >= 3 ? "sm:col-span-2" : ""}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-${field.key}`}
                    className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
                  >
                    {field.label}
                  </label>
                  {tbc && (
                    <span className="text-[11px] font-medium text-unclear-text">
                      {TBC_LABEL}
                    </span>
                  )}
                </div>
                <textarea
                  id={`brief-${field.key}`}
                  rows={field.rows}
                  value={value}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm leading-relaxed focus:border-accent-violet focus:bg-surface ${
                    tbc
                      ? "border-unclear-border bg-unclear-bg italic text-unclear-text"
                      : "border-line bg-surface-subtle/60 text-ink"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="deliverables-checklist-heading"
        className="card-minimal rounded-2xl p-6"
      >
        <div className="mb-4">
          <h3
            id="deliverables-checklist-heading"
            className="font-display text-sm font-semibold text-ink"
          >
            Deliverables checklist
          </h3>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Unconfirmed items stay marked “{TBC_LABEL}”.
          </p>
        </div>

        <ul className="divide-y divide-line">
          {draft.deliverables.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2.5">
              <input
                type="checkbox"
                checked={item.done}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    deliverables: draft.deliverables.map((d) =>
                      d.id === item.id ? { ...d, done: e.target.checked } : d
                    ),
                  })
                }
                aria-label={`Mark deliverable complete: ${item.label}`}
                className="h-4 w-4 rounded border-line-strong accent-accent"
              />
              <input
                type="text"
                value={item.label}
                aria-label="Edit deliverable label"
                onChange={(e) =>
                  onChange({
                    ...draft,
                    deliverables: draft.deliverables.map((d) =>
                      d.id === item.id ? { ...d, label: e.target.value } : d
                    ),
                  })
                }
                className={`min-w-0 flex-1 bg-transparent text-sm focus:outline-none ${
                  item.done ? "line-through text-ink-subtle" : "text-ink"
                } ${!item.confirmed && isTbc(item.label) ? "italic text-unclear-text" : ""}`}
              />
              {!item.confirmed && (
                <span className="hidden shrink-0 text-[11px] font-medium text-unclear-text sm:inline">
                  Unconfirmed
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...draft,
                    deliverables: draft.deliverables.filter(
                      (d) => d.id !== item.id
                    ),
                  })
                }
                aria-label={`Remove deliverable: ${item.label}`}
                className="rounded-lg p-1.5 text-ink-subtle hover:bg-missing-bg hover:text-missing-text"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newDeliverable}
            onChange={(e) => setNewDeliverable(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addDeliverable();
              }
            }}
            placeholder="Add a confirmed deliverable..."
            aria-label="New deliverable"
            className="min-w-0 flex-1 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent-violet focus:bg-surface"
          />
          <button
            type="button"
            onClick={addDeliverable}
            className="btn-press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-4 text-xs font-semibold text-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </section>
    </div>
  );
}
