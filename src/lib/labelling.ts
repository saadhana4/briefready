import {
  DECISION_DEFINITIONS,
  type AnalysisResult,
  type AnalysisSummary,
  type DecisionCheck,
  type DecisionKey,
  type ExtractedItem,
  type MaskingSummary,
  type VerificationStatus,
} from "./types";
import type { GeminiAnalysisInput } from "./schemas";

/**
 * Words that signal subjective or unmeasurable expectations.
 * Always flagged during review and prevent a point from being marked Confirmed.
 */
export const VAGUE_TERMS: ReadonlyArray<string> = [
  "modern",
  "simple",
  "asap",
  "quickly",
  "fast",
  "soon",
  "clean",
  "minimal",
  "minimalist",
  "easy",
  "user-friendly",
  "intuitive",
  "nice",
  "seamless",
  "flexible",
  "affordable",
  "cheap",
  "high-end",
  "polished",
  "professional",
  "roughly",
  "around",
  "basic",
  "some",
  "few",
  "etc",
];

/**
 * Words or phrases that signal tentative, optional, or non-committal scope.
 * A hedged point can NEVER be labelled Confirmed.
 */
export const HEDGED_PHRASES: ReadonlyArray<string> = [
  "maybe",
  "perhaps",
  "possibly",
  "probably",
  "might",
  "could",
  "hopefully",
  "tentative",
  "tentatively",
  "thinking about",
  "thinking of",
  "if possible",
  "if budget allows",
  "if it's easy",
  "ideally",
  "not sure",
  "still figuring out",
  "haven't locked down",
  "tbd",
  "to be decided",
  "to be confirmed",
  "depending on",
  "subject to",
  "later",
  "we'd love to",
  "would love to",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchingTerms(
  text: string,
  dictionary: ReadonlyArray<string>
): string[] {
  const matches: string[] = [];
  const lower = text.toLowerCase();

  for (const term of dictionary) {
    const escaped = escapeRegex(term);
    // Use word boundaries around alphanumerics so "asap" matches "ASAP," and not "asapx".
    const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
    if (regex.test(lower)) {
      matches.push(term);
    }
  }

  return matches;
}

export function detectVagueTerms(text: string): string[] {
  return findMatchingTerms(text, VAGUE_TERMS);
}

export function detectHedgedTerms(text: string): string[] {
  return findMatchingTerms(text, HEDGED_PHRASES);
}

export interface QuoteSpan {
  start: number;
  end: number;
}

/**
 * Returns the exact character range of a verbatim quote in `sourceText`,
 * or null if the quote is empty or not an exact substring.
 */
export function findQuoteSpan(
  quote: string | null | undefined,
  sourceText: string
): QuoteSpan | null {
  if (!quote) return null;
  const trimmed = quote.trim();
  if (trimmed.length === 0) return null;
  const start = sourceText.indexOf(trimmed);
  if (start === -1) return null;
  return { start, end: start + trimmed.length };
}

/**
 * Verifies whether a quote appears as an exact substring of the source text.
 */
export function isExactSubstring(
  quote: string | null | undefined,
  sourceText: string
): boolean {
  return findQuoteSpan(quote, sourceText) !== null;
}

/**
 * Checks whether a quote exists in the raw original request or in the masked
 * copy sent to Gemini. Returns which text matched so the UI can highlight it
 * in the exact right view.
 */
export function verifyQuoteMatch(
  quote: string | null | undefined,
  originalRequest: string,
  maskedRequest: string
): { verified: boolean; matchedIn: "original" | "masked" | "none" } {
  if (isExactSubstring(quote, originalRequest)) {
    return { verified: true, matchedIn: "original" };
  }
  if (isExactSubstring(quote, maskedRequest)) {
    return { verified: true, matchedIn: "masked" };
  }
  return { verified: false, matchedIn: "none" };
}

function evaluateStatus(params: {
  aiStatus: VerificationStatus;
  quote: string | null;
  sourceText: string;
  originalRequest: string;
  summary: string;
}): {
  status: VerificationStatus;
  quoteVerified: boolean;
  vagueTerms: string[];
  hedgedTerms: string[];
  reasons: string[];
} {
  const { aiStatus, quote, sourceText, originalRequest, summary } = params;
  const reasons: string[] = [];

  const hasQuote = Boolean(quote && quote.trim().length > 0);
  const verifiedAgainstSource =
    hasQuote &&
    (isExactSubstring(quote, sourceText) ||
      isExactSubstring(quote, originalRequest));

  // Scan the quote (primary evidence) plus the summary for vague/hedged cues.
  const textToScan = [quote ?? "", summary].join(" ");
  const vagueTerms = detectVagueTerms(textToScan);
  const hedgedTerms = detectHedgedTerms(textToScan);

  let status: VerificationStatus = aiStatus;

  if (aiStatus === "Missing") {
    if (!hasQuote) {
      reasons.push("No direct statement found in the request.");
    }
    return {
      status: "Missing",
      quoteVerified: verifiedAgainstSource,
      vagueTerms,
      hedgedTerms,
      reasons,
    };
  }

  // Confirmed and Unclear both require an exact quote from the request.
  if (!hasQuote) {
    status = "Missing";
    reasons.push("Missing required quote — downgraded from " + aiStatus + " to Missing.");
  } else if (!verifiedAgainstSource) {
    if (status === "Confirmed") {
      status = "Unclear";
    }
    reasons.push(
      "Quote is not an exact substring of the request — cannot be Confirmed."
    );
  }

  if (hedgedTerms.length > 0 && status === "Confirmed") {
    status = "Unclear";
    reasons.push(
      `Contains hedged wording (${hedgedTerms.join(", ")}) — never Confirmed.`
    );
  }

  if (vagueTerms.length > 0 && status === "Confirmed") {
    status = "Unclear";
    reasons.push(
      `Contains vague term(s) (${vagueTerms.join(", ")}) — needs clarification.`
    );
  }

  if (reasons.length === 0) {
    if (status === "Confirmed") {
      reasons.push("Verified exact quote with concrete, unambiguous wording.");
    } else {
      reasons.push("Flagged as unclear for client clarification.");
    }
  }

  return {
    status,
    quoteVerified: verifiedAgainstSource,
    vagueTerms,
    hedgedTerms,
    reasons,
  };
}

function buildItemId(index: number, category: string): string {
  return `${category}-${index + 1}`;
}

export function buildVerifiedAnalysis(params: {
  aiOutput: GeminiAnalysisInput;
  originalRequest: string;
  maskedRequest: string;
  masking: MaskingSummary;
  modelUsed: string;
}): AnalysisResult {
  const { aiOutput, originalRequest, maskedRequest, masking, modelUsed } = params;

  const items: ExtractedItem[] = aiOutput.items.map((raw, index) => {
    const quote = raw.quote ? raw.quote.trim() || null : null;
    const evaluation = evaluateStatus({
      aiStatus: raw.status,
      quote,
      sourceText: maskedRequest,
      originalRequest,
      summary: raw.summary,
    });

    return {
      id: buildItemId(index, raw.category),
      category: raw.category,
      summary: raw.summary.trim(),
      status: evaluation.status,
      aiStatus: raw.status,
      quote,
      quoteVerified: evaluation.quoteVerified,
      vagueTerms: evaluation.vagueTerms,
      hedgedTerms: evaluation.hedgedTerms,
      statusReasons: evaluation.reasons,
      decisionKey: raw.decisionKey ?? null,
      notes: raw.notes ?? null,
      possibleMeanings: raw.possibleMeanings?.slice(0, 3) ?? [],
    };
  });

  // Always check all 6 fixed required decisions.
  const aiDecisionMap = new Map<
    DecisionKey,
    GeminiAnalysisInput["decisions"][number]
  >();
  for (const d of aiOutput.decisions) {
    if (!aiDecisionMap.has(d.key)) {
      aiDecisionMap.set(d.key, d);
    }
  }

  const decisions: DecisionCheck[] = DECISION_DEFINITIONS.map((def) => {
    const candidate = aiDecisionMap.get(def.key);
    if (!candidate) {
      return {
        key: def.key,
        label: def.label,
        status: "Missing",
        quote: null,
        quoteVerified: false,
        summary: `Not specified in the client request (${def.promptDescription.toLowerCase()})`,
        vagueTerms: [],
        hedgedTerms: [],
        reason: "Required decision was absent from the extracted output.",
      };
    }

    const quote = candidate.quote ? candidate.quote.trim() || null : null;
    const evaluation = evaluateStatus({
      aiStatus: candidate.status,
      quote,
      sourceText: maskedRequest,
      originalRequest,
      summary: candidate.summary,
    });

    return {
      key: def.key,
      label: def.label,
      status: evaluation.status,
      quote,
      quoteVerified: evaluation.quoteVerified,
      summary: candidate.summary.trim(),
      vagueTerms: evaluation.vagueTerms,
      hedgedTerms: evaluation.hedgedTerms,
      reason: evaluation.reasons.join(" "),
      possibleMeanings: candidate.possibleMeanings?.slice(0, 3) ?? [],
    };
  });

  const requestVagueTerms = detectVagueTerms(originalRequest);
  const requestHedgedTerms = detectHedgedTerms(originalRequest);

  const summary: AnalysisSummary = {
    confirmedCount: items.filter((i) => i.status === "Confirmed").length,
    unclearCount: items.filter((i) => i.status === "Unclear").length,
    missingCount: decisions.filter((d) => d.status === "Missing").length,
    vagueFlagCount: items.filter((i) => i.vagueTerms.length > 0).length,
    hedgedFlagCount: items.filter((i) => i.hedgedTerms.length > 0).length,
    verifiedQuotesCount: items.filter((i) => i.quoteVerified).length,
    failedQuotesCount: items.filter(
      (i) => i.quote !== null && i.quote.length > 0 && !i.quoteVerified
    ).length,
  };

  return {
    projectTitle: aiOutput.projectTitle.trim(),
    originalRequest,
    maskedRequest,
    masking,
    items,
    decisions,
    requestVagueTerms,
    requestHedgedTerms,
    summary,
    modelUsed,
    analysedAt: new Date().toISOString(),
  };
}
