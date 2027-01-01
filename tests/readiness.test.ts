import { describe, expect, it } from "vitest";
import { buildReadinessReport } from "@/lib/readiness";
import { buildVerifiedAnalysis } from "@/lib/labelling";

describe("buildReadinessReport", () => {
  it("ranks missing budget and pages above content provider and definition of done", () => {
    const source = "We need a basic site with a contact form.";
    const analysis = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Readiness Test",
        items: [],
        decisions: [
          {
            key: "features",
            status: "Confirmed",
            summary: "Contact form",
            quote: "contact form",
          },
        ],
      },
    });

    const report = buildReadinessReport(analysis);
    expect(report.confirmedDecisions).toBe(1);
    expect(report.openDecisionsCount).toBe(5);
    expect(report.tier).toBe("Not ready to kick off");
    expect(report.rankedBlockers[0].decisionKey).toBe("budget");
    expect(report.rankedBlockers[1].decisionKey).toBe("pages");
    expect(report.rankedBlockers[0].blockingScore).toBeGreaterThan(
      report.rankedBlockers[report.rankedBlockers.length - 1].blockingScore
    );
  });

  it("reports 100% Ready to kick off when all 6 decisions are verified Confirmed", () => {
    const source =
      "Pages: Home and About. Features: contact form. Content: client supplies copy. Deadline: April 10, 2027. Budget: $8,000 fixed. Done: signed UAT checklist.";
    const analysis = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Complete Brief",
        items: [],
        decisions: [
          { key: "pages", status: "Confirmed", summary: "Home and About", quote: "Pages: Home and About." },
          { key: "features", status: "Confirmed", summary: "Contact form", quote: "Features: contact form." },
          { key: "content_provider", status: "Confirmed", summary: "Client supplies copy", quote: "Content: client supplies copy." },
          { key: "deadline", status: "Confirmed", summary: "April 10, 2027", quote: "Deadline: April 10, 2027." },
          { key: "budget", status: "Confirmed", summary: "$8,000 fixed", quote: "Budget: $8,000 fixed." },
          { key: "definition_of_done", status: "Confirmed", summary: "Signed UAT checklist", quote: "Done: signed UAT checklist." },
        ],
      },
    });

    const report = buildReadinessReport(analysis);
    expect(report.score).toBe(100);
    expect(report.tier).toBe("Ready to kick off");
    expect(report.rankedBlockers).toHaveLength(0);
  });
});
