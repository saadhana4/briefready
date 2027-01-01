import { describe, expect, it } from "vitest";
import {
  buildBriefDraft,
  buildClientQuestions,
  formatBriefMarkdown,
  TBC_LABEL,
} from "@/lib/brief-builder";
import { buildVerifiedAnalysis } from "@/lib/labelling";

function makeSampleAnalysis() {
  const source =
    "Build Home, About, and Contact pages. Maybe add a blog. Modern design ASAP. Contact form sends leads.";
  return buildVerifiedAnalysis({
    originalRequest: source,
    maskedRequest: source,
    masking: { emailCount: 0, phoneCount: 0 },
    modelUsed: "test-model",
    aiOutput: {
      projectTitle: "Northleaf Site",
      items: [
        {
          category: "deliverable",
          summary: "Home, About, and Contact pages",
          status: "Confirmed",
          quote: "Build Home, About, and Contact pages.",
          decisionKey: "pages",
          notes: null,
        },
        {
          category: "deliverable",
          summary: "Blog section",
          status: "Confirmed",
          quote: "Maybe add a blog.",
          decisionKey: "features",
          notes: null,
        },
        {
          category: "feature",
          summary: "Contact form",
          status: "Confirmed",
          quote: "Contact form sends leads.",
          decisionKey: "features",
          notes: null,
        },
        {
          category: "constraint",
          summary: "Modern design delivered ASAP",
          status: "Unclear",
          quote: "Modern design ASAP.",
          decisionKey: null,
          notes: null,
        },
      ],
      decisions: [
        {
          key: "pages",
          status: "Confirmed",
          summary: "Home, About, and Contact pages",
          quote: "Build Home, About, and Contact pages.",
        },
        {
          key: "features",
          status: "Confirmed",
          summary: "Contact form",
          quote: "Contact form sends leads.",
        },
        {
          key: "deadline",
          status: "Missing",
          summary: "Not specified",
          quote: null,
        },
      ],
    },
  });
}

describe("buildBriefDraft", () => {
  it("uses only Confirmed verified items and sets everything else to To be confirmed", () => {
    const draft = buildBriefDraft(makeSampleAnalysis());

    expect(draft.pagesScope).toBe("Home, About, and Contact pages");
    expect(draft.features).toContain("Contact form");
    expect(draft.features).not.toContain("Blog");
    expect(draft.contentProvider).toBe(TBC_LABEL);
    expect(draft.deadline).toBe(TBC_LABEL);
    expect(draft.budget).toBe(TBC_LABEL);
    expect(draft.definitionOfDone).toBe(TBC_LABEL);
    expect(draft.constraints).toBe(TBC_LABEL);

    // Unconfirmed deliverable must read "To be confirmed"
    expect(draft.deliverables[0].label).toBe("Home, About, and Contact pages");
    expect(draft.deliverables[0].confirmed).toBe(true);
    expect(draft.deliverables[1].label).toBe(TBC_LABEL);
    expect(draft.deliverables[1].confirmed).toBe(false);
  });

  it("formats editable brief cleanly as Markdown", () => {
    const markdown = formatBriefMarkdown(buildBriefDraft(makeSampleAnalysis()));
    expect(markdown).toContain("# Northleaf Site");
    expect(markdown).toContain("**Budget:** To be confirmed");
    expect(markdown).toContain("## Deliverables Checklist");
  });
});

describe("buildClientQuestions", () => {
  it("prioritises High blocking decisions before Medium/Low items", () => {
    const questions = buildClientQuestions(makeSampleAnalysis());
    expect(questions.length).toBeGreaterThan(0);
    expect(questions[0].priority).toBe("High");
    expect(questions[0].rank).toBe(1);

    const vagueQ = questions.find((q) => q.vagueTerms.includes("modern"));
    expect(vagueQ).toBeDefined();
    expect(vagueQ!.possibleMeanings.length).toBeGreaterThanOrEqual(2);
  });
});
