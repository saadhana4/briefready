import type { BriefDraft } from "./brief-builder";
import type { AnalysisResult } from "./types";

/**
 * Pure browser-local history for REAL analyses run by this user.
 * Never seeds mock briefs. Fails silently in restricted storage modes.
 */
export interface LocalBriefEntry {
  id: string;
  title: string;
  score: number;
  updatedAt: string;
  analysis: AnalysisResult;
  briefDraft: BriefDraft;
}

const STORAGE_KEY = "briefready-recent-briefs-v1";
const MAX_ENTRIES = 15;

export function loadLocalBriefs(): LocalBriefEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalBriefEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as LocalBriefEntry).id === "string" &&
        typeof (item as LocalBriefEntry).title === "string"
    );
  } catch {
    return [];
  }
}

export function upsertLocalBrief(entry: LocalBriefEntry): LocalBriefEntry[] {
  const existing = loadLocalBriefs().filter((b) => b.id !== entry.id);
  const next = [entry, ...existing].slice(0, MAX_ENTRIES);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota or storage restriction errors.
    }
  }
  return next;
}

export function deleteLocalBrief(id: string): LocalBriefEntry[] {
  const next = loadLocalBriefs().filter((b) => b.id !== id);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage restriction errors.
    }
  }
  return next;
}
