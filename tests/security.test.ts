import { describe, expect, it } from "vitest";
import {
  generateSecretToken,
  hashToken,
  verifyTokenHash,
} from "@/lib/security";
import {
  applyAcceptedAnswers,
  SOMETHING_ELSE_VALUE,
} from "@/lib/answer-diff";
import { buildBriefDraft, buildClientQuestions, TBC_LABEL } from "@/lib/brief-builder";
import { buildVerifiedAnalysis } from "@/lib/labelling";

describe("security tokens", () => {
  it("generates unique, high-entropy URL-safe tokens", () => {
    const a = generateSecretToken();
    const b = generateSecretToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(42);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("hashes tokens and verifies with constant-time comparison", () => {
    const token = generateSecretToken();
    const hash = hashToken(token);
    expect(hash).not.toContain(token);
    expect(verifyTokenHash(token, hash)).toBe(true);
    expect(verifyTokenHash("wrong-token", hash)).toBe(false);
    expect(verifyTokenHash(null, hash)).toBe(false);
  });
});

describe("applyAcceptedAnswers", () => {
  it("updates only accepted fields and reports exact before -> after diffs", () => {
    const source = "We need a website with a modern look.";
    const analysis = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Acme Website",
        items: [
          {
            category: "constraint",
            summary: "Modern visual style",
            status: "Unclear",
            quote: "We need a website with a modern look.",
            decisionKey: null,
            notes: null,
          },
        ],
        decisions: [],
      },
    });
    const draft = buildBriefDraft(analysis);
    const questions = buildClientQuestions(analysis);
    const budgetQ = questions.find((q) => q.decisionKey === "budget")!;
    const modernQ = questions.find((q) => q.vagueTerms.includes("modern"))!;

    const { updatedDraft, updatedAnalysis, changes } = applyAcceptedAnswers({
      draft,
      analysis,
      questions,
      acceptedAnswers: [
        {
          id: "ans-1",
          questionId: budgetQ.id,
          selectedMeaning: null,
          customAnswer: "$12,000 fixed",
        },
        {
          id: "ans-2",
          questionId: modernQ.id,
          selectedMeaning: SOMETHING_ELSE_VALUE,
          customAnswer: "Match Stripe editorial layout",
        },
      ],
    });

    expect(updatedDraft.budget).toBe("$12,000 fixed");
    expect(updatedDraft.deadline).toBe(TBC_LABEL);
    expect(updatedDraft.constraints).toContain("Match Stripe editorial layout");
    expect(
      updatedAnalysis.decisions.find((d) => d.key === "budget")?.status
    ).toBe("Confirmed");
    expect(changes).toHaveLength(2);
    expect(changes[0].before).toBe(TBC_LABEL);
    expect(changes[0].after).toBe("$12,000 fixed");
  });
});
