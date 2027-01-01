import { describe, expect, it } from "vitest";
import {
  buildVerifiedAnalysis,
  detectHedgedTerms,
  detectVagueTerms,
  findQuoteSpan,
  isExactSubstring,
  verifyQuoteMatch,
} from "@/lib/labelling";

describe("vague and hedged wording detection", () => {
  it("flags vague terms case-insensitively with word boundaries", () => {
    const found = detectVagueTerms(
      "We need a MODERN, simple site built quickly — ASAP!"
    );
    expect(found).toContain("modern");
    expect(found).toContain("simple");
    expect(found).toContain("quickly");
    expect(found).toContain("asap");
  });

  it("flags hedged phrasing such as maybe, probably, and if possible", () => {
    const found = detectHedgedTerms(
      "Maybe add a blog, probably launch by May if possible."
    );
    expect(found).toContain("maybe");
    expect(found).toContain("probably");
    expect(found).toContain("if possible");
  });
});

describe("quote substring verification", () => {
  const source = "Home, About, Services, and Contact pages are required.";

  it("accepts exact verbatim substrings", () => {
    expect(
      isExactSubstring("Home, About, Services, and Contact pages", source)
    ).toBe(true);
  });

  it("rejects paraphrased or altered quotes", () => {
    expect(
      isExactSubstring("Home, About and Contact pages are required.", source)
    ).toBe(false);
    expect(isExactSubstring("", source)).toBe(false);
    expect(isExactSubstring(null, source)).toBe(false);
  });

  it("returns exact highlight offsets with findQuoteSpan", () => {
    const span = findQuoteSpan("About, Services", source);
    expect(span).toEqual({ start: 6, end: 21 });
    expect(source.slice(span!.start, span!.end)).toBe("About, Services");
    expect(findQuoteSpan("not present", source)).toBeNull();
  });

  it("matches masked quotes against maskedRequest without leaking raw contact info", () => {
    const raw = "Send leads to maya@example.com daily.";
    const masked = "Send leads to [EMAIL_1] daily.";
    expect(verifyQuoteMatch("Send leads to [EMAIL_1] daily.", raw, masked)).toEqual({
      verified: true,
      matchedIn: "masked",
    });
    expect(verifyQuoteMatch("Send leads to fake@example.com", raw, masked)).toEqual({
      verified: false,
      matchedIn: "none",
    });
  });
});

describe("buildVerifiedAnalysis labelling rules", () => {
  const source =
    "Build Home, About, and Contact pages. Maybe add a blog later. We need a modern design ASAP.";

  it("downgrades hedged items so they are never Confirmed", () => {
    const result = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Test Project",
        items: [
          {
            category: "feature",
            summary: "Add a blog",
            status: "Confirmed",
            quote: "Maybe add a blog later.",
            decisionKey: "features",
            notes: null,
          },
        ],
        decisions: [],
      },
    });

    expect(result.items[0].status).toBe("Unclear");
    expect(result.items[0].hedgedTerms).toContain("maybe");
  });

  it("downgrades vague wording so it is never Confirmed", () => {
    const result = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Test Project",
        items: [
          {
            category: "constraint",
            summary: "Modern visual design delivered urgently",
            status: "Confirmed",
            quote: "We need a modern design ASAP.",
            decisionKey: null,
            notes: null,
          },
        ],
        decisions: [],
      },
    });

    expect(result.items[0].status).toBe("Unclear");
    expect(result.items[0].vagueTerms).toContain("modern");
    expect(result.items[0].vagueTerms).toContain("asap");
  });

  it("downgrades Confirmed items when quote is not an exact substring", () => {
    const result = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Test Project",
        items: [
          {
            category: "deliverable",
            summary: "Four marketing pages",
            status: "Confirmed",
            quote: "Build four marketing pages",
            decisionKey: "pages",
            notes: null,
          },
        ],
        decisions: [],
      },
    });

    expect(result.items[0].quoteVerified).toBe(false);
    expect(result.items[0].status).toBe("Unclear");
  });

  it("always checks all 6 fixed required decisions and marks omitted ones Missing", () => {
    const result = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Test Project",
        items: [],
        decisions: [
          {
            key: "pages",
            status: "Confirmed",
            summary: "Home, About, and Contact pages",
            quote: "Build Home, About, and Contact pages.",
          },
        ],
      },
    });

    expect(result.decisions).toHaveLength(6);
    const byKey = new Map(result.decisions.map((d) => [d.key, d]));
    expect(byKey.get("pages")?.status).toBe("Confirmed");
    expect(byKey.get("features")?.status).toBe("Missing");
    expect(byKey.get("content_provider")?.status).toBe("Missing");
    expect(byKey.get("deadline")?.status).toBe("Missing");
    expect(byKey.get("budget")?.status).toBe("Missing");
    expect(byKey.get("definition_of_done")?.status).toBe("Missing");
  });

  it("downgrades Confirmed/Unclear items with null quote to Missing", () => {
    const result = buildVerifiedAnalysis({
      originalRequest: source,
      maskedRequest: source,
      masking: { emailCount: 0, phoneCount: 0 },
      modelUsed: "test-model",
      aiOutput: {
        projectTitle: "Test Project",
        items: [
          {
            category: "date",
            summary: "Launch date next month",
            status: "Confirmed",
            quote: null,
            decisionKey: "deadline",
            notes: null,
          },
        ],
        decisions: [],
      },
    });

    expect(result.items[0].status).toBe("Missing");
    expect(result.items[0].quoteVerified).toBe(false);
  });
});
