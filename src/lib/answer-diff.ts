import type { BriefDraft, ClientQuestion } from "./brief-builder";
import { TBC_LABEL } from "./brief-builder";
import type { AnalysisResult, DecisionKey } from "./types";

export const SOMETHING_ELSE_VALUE = "__something_else__";

export interface StoredClientAnswer {
  id: string;
  questionId: string;
  selectedMeaning: string | null;
  customAnswer: string | null;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  reviewedAt: string | null;
}

export interface AnswerChangeDiff {
  answerId: string;
  questionId: string;
  fieldLabel: string;
  targetField: string;
  before: string;
  after: string;
}

export function formatClientAnswerText(answer: {
  selectedMeaning: string | null;
  customAnswer: string | null;
}): string {
  const custom = answer.customAnswer?.trim();
  const selected = answer.selectedMeaning?.trim();

  if (selected && selected !== SOMETHING_ELSE_VALUE) {
    return custom ? `${selected} (${custom})` : selected;
  }
  return custom ?? "";
}

function decisionKeyToBriefField(
  key: DecisionKey
): keyof Pick<
  BriefDraft,
  | "pagesScope"
  | "features"
  | "contentProvider"
  | "deadline"
  | "budget"
  | "definitionOfDone"
> {
  switch (key) {
    case "pages":
      return "pagesScope";
    case "features":
      return "features";
    case "content_provider":
      return "contentProvider";
    case "deadline":
      return "deadline";
    case "budget":
      return "budget";
    case "definition_of_done":
      return "definitionOfDone";
  }
}

function isTbcValue(value: string): boolean {
  return value.trim().toLowerCase() === TBC_LABEL.toLowerCase();
}

/**
 * Pure preview helper showing exactly what would change in the editable brief
 * if the owner accepts a client's answer. Does NOT mutate input objects.
 */
export function computeAnswerDiff(
  draft: BriefDraft,
  question: ClientQuestion | undefined,
  answer: { id: string; questionId: string; selectedMeaning: string | null; customAnswer: string | null }
): AnswerChangeDiff {
  const answerText = formatClientAnswerText(answer);
  if (!question) {
    return {
      answerId: answer.id,
      questionId: answer.questionId,
      fieldLabel: "Unmatched question",
      targetField: "none",
      before: TBC_LABEL,
      after: answerText,
    };
  }

  if (question.targetType === "decision" && question.decisionKey) {
    const field = decisionKeyToBriefField(question.decisionKey);
    const before = draft[field];
    const after =
      isTbcValue(before) || field !== "features"
        ? answerText
        : `${before}\n- ${answerText}`;
    return {
      answerId: answer.id,
      questionId: answer.questionId,
      fieldLabel: question.topic,
      targetField: field,
      before,
      after,
    };
  }

  const before = draft.constraints;
  const after = isTbcValue(before)
    ? `- ${question.topic}: ${answerText}`
    : `${before}\n- ${question.topic}: ${answerText}`;

  return {
    answerId: answer.id,
    questionId: answer.questionId,
    fieldLabel: `Clarification: ${question.topic}`,
    targetField: "constraints",
    before,
    after,
  };
}

/**
 * Applies owner-accepted client answers to the brief draft and analysis record,
 * returning the updated copies plus an explicit list of field changes.
 */
export function applyAcceptedAnswers(params: {
  draft: BriefDraft;
  analysis: AnalysisResult;
  questions: ClientQuestion[];
  acceptedAnswers: Array<{
    id: string;
    questionId: string;
    selectedMeaning: string | null;
    customAnswer: string | null;
  }>;
}): {
  updatedDraft: BriefDraft;
  updatedAnalysis: AnalysisResult;
  changes: AnswerChangeDiff[];
} {
  let updatedDraft: BriefDraft = {
    ...params.draft,
    deliverables: params.draft.deliverables.map((d) => ({ ...d })),
  };
  const updatedDecisions = params.analysis.decisions.map((d) => ({ ...d }));
  const updatedItems = params.analysis.items.map((i) => ({ ...i }));
  const questionMap = new Map(params.questions.map((q) => [q.id, q]));
  const changes: AnswerChangeDiff[] = [];

  for (const answer of params.acceptedAnswers) {
    const question = questionMap.get(answer.questionId);
    const answerText = formatClientAnswerText(answer);
    if (!question || !answerText) continue;

    const diff = computeAnswerDiff(updatedDraft, question, answer);
    changes.push(diff);

    if (question.targetType === "decision" && question.decisionKey) {
      const field = decisionKeyToBriefField(question.decisionKey);
      updatedDraft = { ...updatedDraft, [field]: diff.after };

      const idx = updatedDecisions.findIndex(
        (d) => d.key === question.decisionKey
      );
      if (idx >= 0) {
        updatedDecisions[idx] = {
          ...updatedDecisions[idx],
          status: "Confirmed",
          summary: answerText,
          quote: updatedDecisions[idx].quote ?? `Client answer: ${answerText}`,
          quoteVerified: true,
          reason: "Confirmed by owner after reviewing client answer link response.",
        };
      }
    } else if (question.targetType === "item") {
      const itemIdx = updatedItems.findIndex((i) => i.id === question.targetId);
      if (itemIdx >= 0) {
        const item = updatedItems[itemIdx];
        updatedItems[itemIdx] = {
          ...item,
          status: "Confirmed",
          summary: `${item.summary} — ${answerText}`,
          quoteVerified: true,
          statusReasons: [
            "Confirmed by owner after reviewing client answer link response.",
          ],
        };

        if (item.category === "deliverable") {
          updatedDraft = {
            ...updatedDraft,
            deliverables: updatedDraft.deliverables.map((d) =>
              d.id === item.id
                ? { ...d, label: `${item.summary} — ${answerText}`, confirmed: true }
                : d
            ),
          };
        } else if (item.category === "feature") {
          updatedDraft = {
            ...updatedDraft,
            features: isTbcValue(updatedDraft.features)
              ? `- ${item.summary}: ${answerText}`
              : `${updatedDraft.features}\n- ${item.summary}: ${answerText}`,
          };
        } else if (item.category === "date") {
          updatedDraft = {
            ...updatedDraft,
            dates: isTbcValue(updatedDraft.dates)
              ? `- ${item.summary}: ${answerText}`
              : `${updatedDraft.dates}\n- ${item.summary}: ${answerText}`,
          };
        } else if (item.category === "responsibility") {
          updatedDraft = {
            ...updatedDraft,
            responsibilities: isTbcValue(updatedDraft.responsibilities)
              ? `- ${item.summary}: ${answerText}`
              : `${updatedDraft.responsibilities}\n- ${item.summary}: ${answerText}`,
          };
        } else {
          updatedDraft = { ...updatedDraft, constraints: diff.after };
        }
      } else {
        updatedDraft = { ...updatedDraft, constraints: diff.after };
      }
    }
  }

  const updatedAnalysis: AnalysisResult = {
    ...params.analysis,
    items: updatedItems,
    decisions: updatedDecisions,
    summary: {
      confirmedCount: updatedItems.filter((i) => i.status === "Confirmed").length,
      unclearCount: updatedItems.filter((i) => i.status === "Unclear").length,
      missingCount: updatedDecisions.filter((d) => d.status === "Missing").length,
      vagueFlagCount: updatedItems.filter((i) => i.vagueTerms.length > 0).length,
      hedgedFlagCount: updatedItems.filter((i) => i.hedgedTerms.length > 0).length,
      verifiedQuotesCount: updatedItems.filter((i) => i.quoteVerified).length,
      failedQuotesCount: updatedItems.filter(
        (i) => i.quote !== null && i.quote.length > 0 && !i.quoteVerified
      ).length,
    },
  };

  return { updatedDraft, updatedAnalysis, changes };
}
