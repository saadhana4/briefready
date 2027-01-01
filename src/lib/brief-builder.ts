import type {
  AnalysisResult,
  DecisionCheck,
  DecisionKey,
  ExtractedItem,
} from "./types";

export const TBC_LABEL = "To be confirmed";

export interface DeliverableChecklistItem {
  id: string;
  label: string;
  confirmed: boolean;
  done: boolean;
  sourceQuote: string | null;
}

export interface BriefDraft {
  projectTitle: string;
  pagesScope: string;
  features: string;
  contentProvider: string;
  deadline: string;
  budget: string;
  definitionOfDone: string;
  constraints: string;
  dates: string;
  responsibilities: string;
  deliverables: DeliverableChecklistItem[];
}

export type QuestionPriority = "High" | "Medium" | "Low";

export interface ClientQuestion {
  id: string;
  rank: number;
  priority: QuestionPriority;
  targetType: "decision" | "item";
  targetId: string;
  decisionKey: DecisionKey | null;
  topic: string;
  question: string;
  reason: string;
  relatedQuote: string | null;
  vagueTerms: string[];
  hedgedTerms: string[];
  possibleMeanings: string[];
}

function decisionValue(decision: DecisionCheck | undefined): string {
  if (!decision || decision.status !== "Confirmed" || !decision.quoteVerified) {
    return TBC_LABEL;
  }
  return decision.summary;
}

function confirmedItemsText(items: ExtractedItem[]): string {
  const confirmed = items.filter(
    (item) => item.status === "Confirmed" && item.quoteVerified
  );
  if (confirmed.length === 0) return TBC_LABEL;
  return confirmed.map((item) => `- ${item.summary}`).join("\n");
}

/**
 * Builds an editable brief draft strictly from Confirmed, quote-verified items.
 * Anything Unclear, Missing, or unverified defaults to "To be confirmed".
 */
export function buildBriefDraft(analysis: AnalysisResult): BriefDraft {
  const byDecision = new Map(analysis.decisions.map((d) => [d.key, d]));

  const confirmedFeatures = analysis.items.filter(
    (i) =>
      i.category === "feature" && i.status === "Confirmed" && i.quoteVerified
  );
  const featuresDecision = byDecision.get("features");
  const featuresText =
    confirmedFeatures.length > 0
      ? confirmedFeatures.map((i) => `- ${i.summary}`).join("\n")
      : decisionValue(featuresDecision);

  const deliverableItems = analysis.items.filter(
    (i) => i.category === "deliverable"
  );

  const deliverables: DeliverableChecklistItem[] =
    deliverableItems.length > 0
      ? deliverableItems.map((item) => {
          const isConfirmed =
            item.status === "Confirmed" && item.quoteVerified;
          return {
            id: item.id,
            label: isConfirmed ? item.summary : TBC_LABEL,
            confirmed: isConfirmed,
            done: false,
            sourceQuote: item.quote,
          };
        })
      : [
          {
            id: "deliverable-tbc-1",
            label: TBC_LABEL,
            confirmed: false,
            done: false,
            sourceQuote: null,
          },
        ];

  return {
    projectTitle: analysis.projectTitle,
    pagesScope: decisionValue(byDecision.get("pages")),
    features: featuresText,
    contentProvider: decisionValue(byDecision.get("content_provider")),
    deadline: decisionValue(byDecision.get("deadline")),
    budget: decisionValue(byDecision.get("budget")),
    definitionOfDone: decisionValue(byDecision.get("definition_of_done")),
    constraints: confirmedItemsText(
      analysis.items.filter((i) => i.category === "constraint")
    ),
    dates: confirmedItemsText(
      analysis.items.filter((i) => i.category === "date")
    ),
    responsibilities: confirmedItemsText(
      analysis.items.filter((i) => i.category === "responsibility")
    ),
    deliverables,
  };
}

export function formatBriefMarkdown(draft: BriefDraft): string {
  const checklistLines = draft.deliverables
    .map((d) => `- [${d.done ? "x" : " "}] ${d.label}`)
    .join("\n");

  return [
    `# ${draft.projectTitle}`,
    "",
    "## Scope & Decisions",
    `- **Pages / scope:** ${draft.pagesScope}`,
    `- **Content provider:** ${draft.contentProvider}`,
    `- **Deadline:** ${draft.deadline}`,
    `- **Budget:** ${draft.budget}`,
    `- **Definition of done:** ${draft.definitionOfDone}`,
    "",
    "## Features",
    draft.features,
    "",
    "## Constraints",
    draft.constraints,
    "",
    "## Dates & Milestones",
    draft.dates,
    "",
    "## Responsibilities",
    draft.responsibilities,
    "",
    "## Deliverables Checklist",
    checklistLines,
  ].join("\n");
}

const VAGUE_MEANING_OPTIONS: Record<string, string[]> = {
  modern: [
    "Clean typography, generous whitespace, and subtle motion matching current SaaS sites",
    "Editorial / brand-led visual style with custom photography and strong color contrast",
    "Refreshed version of an existing design system with updated components only",
  ],
  simple: [
    "Single-purpose marketing layout with no user accounts, CMS, or complex integrations",
    "Minimal navigation and fewer than 5 pages with concise copy",
    "Streamlined core workflow first, deferring secondary features to a later phase",
  ],
  asap: [
    "Urgent launch within 2 weeks (reduced scope may be required)",
    "Launch within 4–6 weeks with prioritised MVP scope",
    "Flexible launch once core scope and content are approved",
  ],
  quickly: [
    "Target turnaround under 2 weeks using existing templates/components",
    "Target turnaround of 3–5 weeks with custom design and QA",
    "Phased launch: core pages first, remaining pages in a follow-up sprint",
  ],
  fast: [
    "Fast delivery timeline (please specify target launch date)",
    "Fast page load performance (e.g. Core Web Vitals targets)",
    "Both quick turnaround and performance benchmarks",
  ],
  basic: [
    "Essential defaults only (e.g. metadata, sitemap, alt text)",
    "Standard configuration plus analytics/reporting setup",
    "Custom setup tailored to specific channel or compliance targets",
  ],
  clean: [
    "Minimal visual clutter with grid-aligned layout and neutral palette",
    "Structured information hierarchy focused on scannability",
    "Brand-matched refresh without heavy decorative elements",
  ],
  easy: [
    "Non-technical team can edit copy/images without developer help",
    "Low-effort implementation using out-of-the-box widgets/plugins",
    "Simple 1–2 step user flow for visitors",
  ],
  flexible: [
    "Modular layout sections the team can rearrange later",
    "Timeline or scope can shift based on budget and feedback",
    "Technical architecture able to add integrations later",
  ],
};

function buildDecisionQuestionText(decision: DecisionCheck): string {
  switch (decision.key) {
    case "budget":
      return "What is the approved budget or budget range for this project?";
    case "deadline":
      return "What is the firm target launch date, and is it fixed or flexible?";
    case "pages":
      return "Which exact pages or screens are included in scope for launch?";
    case "features":
      return "Which features are mandatory for launch versus optional for a later phase?";
    case "content_provider":
      return "Who will write, supply, and approve the final copy, images, and brand assets (and by when)?";
    case "definition_of_done":
      return "What specific acceptance criteria will define this project as complete and ready for sign-off?";
  }
}

function decisionPriority(key: DecisionKey): QuestionPriority {
  if (
    key === "budget" ||
    key === "deadline" ||
    key === "pages" ||
    key === "definition_of_done"
  ) {
    return "High";
  }
  return "Medium";
}

function collectPossibleMeanings(
  vagueTerms: string[],
  customMeanings?: string[]
): string[] {
  if (customMeanings && customMeanings.length >= 2) {
    return customMeanings.slice(0, 3);
  }
  for (const term of vagueTerms) {
    const options = VAGUE_MEANING_OPTIONS[term.toLowerCase()];
    if (options && options.length >= 2) {
      return options.slice(0, 3);
    }
  }
  return [];
}

function itemPriority(item: ExtractedItem): QuestionPriority {
  if (item.quote && !item.quoteVerified) return "High";
  if (item.hedgedTerms.length > 0) return "Medium";
  if (item.vagueTerms.length > 0) return "Medium";
  return "Low";
}

const PRIORITY_WEIGHT: Record<QuestionPriority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

/**
 * Generates prioritised client questions for Missing decisions and Unclear items.
 */
export function buildClientQuestions(
  analysis: AnalysisResult
): ClientQuestion[] {
  const questions: Array<Omit<ClientQuestion, "rank">> = [];

  for (const decision of analysis.decisions) {
    if (decision.status === "Confirmed" && decision.quoteVerified) continue;

    const meanings = collectPossibleMeanings(
      decision.vagueTerms,
      decision.possibleMeanings
    );
    questions.push({
      id: `q-decision-${decision.key}`,
      priority: decisionPriority(decision.key),
      targetType: "decision",
      targetId: decision.key,
      decisionKey: decision.key,
      topic: decision.label,
      question:
        decision.status === "Missing"
          ? buildDecisionQuestionText(decision)
          : `Could you clarify "${decision.label}": ${buildDecisionQuestionText(decision)}`,
      reason:
        decision.status === "Missing"
          ? `Required decision is missing from the request.`
          : decision.reason,
      relatedQuote: decision.quote,
      vagueTerms: decision.vagueTerms,
      hedgedTerms: decision.hedgedTerms,
      possibleMeanings: meanings,
    });
  }

  for (const item of analysis.items) {
    if (item.status === "Confirmed" && item.quoteVerified) continue;

    // Avoid duplicating a question already asked for the same decision key if missing.
    if (
      item.decisionKey &&
      questions.some((q) => q.decisionKey === item.decisionKey) &&
      item.vagueTerms.length === 0 &&
      item.hedgedTerms.length === 0
    ) {
      continue;
    }

    const vagueLabel =
      item.vagueTerms.length > 0
        ? `What specifically do you mean by "${item.vagueTerms.join('", "')}" regarding "${item.summary}"?`
        : item.hedgedTerms.length > 0
          ? `Is "${item.summary}" confirmed for this launch, or should it be deferred to a later phase?`
          : `Could you confirm the exact scope and acceptance expectation for "${item.summary}"?`;

    questions.push({
      id: `q-item-${item.id}`,
      priority: itemPriority(item),
      targetType: "item",
      targetId: item.id,
      decisionKey: item.decisionKey,
      topic: item.summary,
      question: vagueLabel,
      reason: item.statusReasons.join(" "),
      relatedQuote: item.quote,
      vagueTerms: item.vagueTerms,
      hedgedTerms: item.hedgedTerms,
      possibleMeanings: collectPossibleMeanings(
        item.vagueTerms,
        item.possibleMeanings
      ),
    });
  }

  questions.sort(
    (a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]
  );

  return questions.map((q, idx) => ({ ...q, rank: idx + 1 }));
}

export function formatQuestionsForCopy(questions: ClientQuestion[]): string {
  return questions
    .map((q) => {
      const quoteLine = q.relatedQuote
        ? `\n   Reference: "${q.relatedQuote}"`
        : "";
      return `${q.rank}. [${q.priority}] ${q.question}${quoteLine}`;
    })
    .join("\n\n");
}
