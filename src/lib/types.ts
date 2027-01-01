export type ItemCategory =
  | "deliverable"
  | "feature"
  | "constraint"
  | "date"
  | "responsibility";

export type VerificationStatus = "Confirmed" | "Unclear" | "Missing";

export type DecisionKey =
  | "pages"
  | "features"
  | "content_provider"
  | "deadline"
  | "budget"
  | "definition_of_done";

export interface ExtractedItem {
  id: string;
  category: ItemCategory;
  summary: string;
  status: VerificationStatus;
  aiStatus: VerificationStatus;
  quote: string | null;
  quoteVerified: boolean;
  vagueTerms: string[];
  hedgedTerms: string[];
  statusReasons: string[];
  decisionKey: DecisionKey | null;
  notes: string | null;
  possibleMeanings?: string[];
}

export interface DecisionCheck {
  key: DecisionKey;
  label: string;
  status: VerificationStatus;
  quote: string | null;
  quoteVerified: boolean;
  summary: string;
  vagueTerms: string[];
  hedgedTerms: string[];
  reason: string;
  possibleMeanings?: string[];
}

export interface AnalysisSummary {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  vagueFlagCount: number;
  hedgedFlagCount: number;
  verifiedQuotesCount: number;
  failedQuotesCount: number;
}

export interface MaskingSummary {
  emailCount: number;
  phoneCount: number;
}

export interface AnalysisResult {
  projectTitle: string;
  originalRequest: string;
  maskedRequest: string;
  masking: MaskingSummary;
  items: ExtractedItem[];
  decisions: DecisionCheck[];
  requestVagueTerms: string[];
  requestHedgedTerms: string[];
  summary: AnalysisSummary;
  modelUsed: string;
  analysedAt: string;
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  deliverable: "Deliverables",
  feature: "Features",
  constraint: "Constraints",
  date: "Dates",
  responsibility: "Responsibilities",
};

export const DECISION_DEFINITIONS: ReadonlyArray<{
  key: DecisionKey;
  label: string;
  promptDescription: string;
}> = [
  {
    key: "pages",
    label: "Pages / scope",
    promptDescription: "Exact pages, screens, or top-level scope boundaries.",
  },
  {
    key: "features",
    label: "Features",
    promptDescription: "Specific functional features required in scope.",
  },
  {
    key: "content_provider",
    label: "Content provider",
    promptDescription: "Who writes, supplies, and approves copy, images, and brand assets.",
  },
  {
    key: "deadline",
    label: "Deadline",
    promptDescription: "Concrete target launch or delivery date.",
  },
  {
    key: "budget",
    label: "Budget",
    promptDescription: "Approved budget, range, or pricing cap.",
  },
  {
    key: "definition_of_done",
    label: "Definition of done",
    promptDescription: "Objective acceptance criteria or sign-off conditions.",
  },
];
