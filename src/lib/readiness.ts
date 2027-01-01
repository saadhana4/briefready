import type {
  AnalysisResult,
  DecisionKey,
  VerificationStatus,
} from "./types";

export type BlockerSeverity = "Critical" | "Major" | "Moderate";

export type ReadinessTier =
  | "Not ready to kick off"
  | "Ready for discovery only"
  | "Ready to kick off";

export interface RankedBlocker {
  id: string;
  rank: number;
  title: string;
  kind: "decision" | "item";
  decisionKey: DecisionKey | null;
  status: VerificationStatus;
  blockingScore: number;
  severity: BlockerSeverity;
  blocksWork: string;
  blockedStages: string[];
  quote: string | null;
  reason: string;
}

export interface ReadinessReport {
  score: number;
  tier: ReadinessTier;
  confirmedDecisions: number;
  totalDecisions: number;
  openDecisionsCount: number;
  openItemsCount: number;
  failedQuotesCount: number;
  rankedBlockers: RankedBlocker[];
}

const DECISION_BLOCKING_META: Record<
  DecisionKey,
  {
    baseScore: number;
    blocksWork: string;
    blockedStages: string[];
  }
> = {
  budget: {
    baseScore: 95,
    blocksWork:
      "Blocks contract approval, scope tier selection, and team allocation.",
    blockedStages: ["Proposal & sign-off", "Kickoff", "Resourcing"],
  },
  pages: {
    baseScore: 90,
    blocksWork:
      "Blocks information architecture, wireframes, design estimate, and build sizing.",
    blockedStages: ["Discovery", "Design", "Engineering"],
  },
  deadline: {
    baseScore: 82,
    blocksWork:
      "Blocks sprint scheduling, staffing commitments, and launch sequencing.",
    blockedStages: ["Planning", "Engineering", "Launch"],
  },
  features: {
    baseScore: 78,
    blocksWork:
      "Blocks technical architecture, third-party integration scoping, and QA plan.",
    blockedStages: ["Architecture", "Engineering", "QA"],
  },
  content_provider: {
    baseScore: 68,
    blocksWork:
      "Blocks real-copy layout approval, CMS population, and pre-launch review.",
    blockedStages: ["Visual design", "CMS setup", "Launch"],
  },
  definition_of_done: {
    baseScore: 60,
    blocksWork:
      "Blocks objective acceptance testing, milestone sign-off, and final handover.",
    blockedStages: ["QA", "Client sign-off", "Handover"],
  },
};

function severityForScore(score: number): BlockerSeverity {
  if (score >= 85) return "Critical";
  if (score >= 65) return "Major";
  return "Moderate";
}

/**
 * Evaluates project kickoff readiness and ranks every open decision and
 * unresolved item by how severely it blocks delivery work.
 */
export function buildReadinessReport(
  analysis: AnalysisResult
): ReadinessReport {
  const blockers: Array<Omit<RankedBlocker, "rank">> = [];

  for (const decision of analysis.decisions) {
    if (decision.status === "Confirmed" && decision.quoteVerified) continue;

    const meta = DECISION_BLOCKING_META[decision.key];
    // Missing decisions block harder than partially stated Unclear decisions.
    const statusBoost = decision.status === "Missing" ? 5 : 0;
    const blockingScore = Math.min(100, meta.baseScore + statusBoost);

    blockers.push({
      id: `blocker-decision-${decision.key}`,
      title: decision.label,
      kind: "decision",
      decisionKey: decision.key,
      status: decision.status,
      blockingScore,
      severity: severityForScore(blockingScore),
      blocksWork: meta.blocksWork,
      blockedStages: meta.blockedStages,
      quote: decision.quote,
      reason: decision.reason,
    });
  }

  for (const item of analysis.items) {
    if (item.status === "Confirmed" && item.quoteVerified) continue;

    // Avoid duplicating items already represented as an open required decision
    // unless the quote failed verification (which deserves explicit visibility).
    const failedQuote = Boolean(item.quote && !item.quoteVerified);
    if (
      item.decisionKey &&
      blockers.some((b) => b.decisionKey === item.decisionKey) &&
      !failedQuote
    ) {
      continue;
    }

    let score = 38;
    if (failedQuote) score += 26;
    if (item.category === "deliverable") score += 16;
    if (item.category === "date") score += 14;
    if (item.category === "responsibility") score += 10;
    if (item.hedgedTerms.length > 0) score += 6;
    if (item.vagueTerms.length > 0) score += 4;
    score = Math.min(92, score);

    blockers.push({
      id: `blocker-item-${item.id}`,
      title: item.summary,
      kind: "item",
      decisionKey: item.decisionKey,
      status: item.status,
      blockingScore: score,
      severity: severityForScore(score),
      blocksWork: failedQuote
        ? "Unverified quote cannot be relied on as confirmed scope."
        : item.category === "deliverable"
          ? "Unclear deliverable risks scope creep and rework during build."
          : item.category === "date"
            ? "Ambiguous timing prevents reliable milestone commitments."
            : "Needs confirmation before locking the delivery plan.",
      blockedStages:
        item.category === "deliverable"
          ? ["Design", "Engineering"]
          : item.category === "date"
            ? ["Planning", "Launch"]
            : ["Discovery"],
      quote: item.quote,
      reason: item.statusReasons.join(" "),
    });
  }

  blockers.sort((a, b) => b.blockingScore - a.blockingScore);
  const rankedBlockers: RankedBlocker[] = blockers.map((b, idx) => ({
    ...b,
    rank: idx + 1,
  }));

  const totalDecisions = analysis.decisions.length;
  const confirmedDecisions = analysis.decisions.filter(
    (d) => d.status === "Confirmed" && d.quoteVerified
  ).length;
  const openDecisionsCount = totalDecisions - confirmedDecisions;
  const failedQuotesCount = analysis.summary.failedQuotesCount;

  const baseRatio = totalDecisions > 0 ? confirmedDecisions / totalDecisions : 0;
  const failedPenalty = Math.min(20, failedQuotesCount * 10);
  const score = Math.max(0, Math.round(baseRatio * 100 - failedPenalty));

  const hasCritical = rankedBlockers.some((b) => b.severity === "Critical");

  let tier: ReadinessTier = "Ready to kick off";
  if (openDecisionsCount > 0 || failedQuotesCount > 0) {
    tier =
      score < 50 || hasCritical
        ? "Not ready to kick off"
        : "Ready for discovery only";
  }

  return {
    score,
    tier,
    confirmedDecisions,
    totalDecisions,
    openDecisionsCount,
    openItemsCount: rankedBlockers.filter((b) => b.kind === "item").length,
    failedQuotesCount,
    rankedBlockers,
  };
}
