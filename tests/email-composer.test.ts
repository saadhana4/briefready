import { describe, expect, it } from "vitest";
import {
  buildClientEmailBody,
  buildClientEmailSubject,
  buildGmailComposeUrl,
  buildMailtoUrl,
  detectFirstEmail,
  MAX_GMAIL_URL_LENGTH,
  MAX_MAILTO_URL_LENGTH,
} from "@/lib/email-composer";
import type { ClientQuestion } from "@/lib/brief-builder";

const sampleQuestions: ClientQuestion[] = [
  {
    id: "q-low",
    rank: 3,
    priority: "Low",
    targetType: "item",
    targetId: "i-1",
    decisionKey: null,
    topic: "Newsletter",
    question: "Should newsletter signup ship in phase 1?",
    reason: "Unclear",
    relatedQuote: "Maybe a newsletter later.",
    vagueTerms: [],
    hedgedTerms: ["maybe"],
    possibleMeanings: [],
  },
  {
    id: "q-high",
    rank: 1,
    priority: "High",
    targetType: "decision",
    targetId: "budget",
    decisionKey: "budget",
    topic: "Budget",
    question: "What is the approved budget?",
    reason: "Missing",
    relatedQuote: null,
    vagueTerms: [],
    hedgedTerms: [],
    possibleMeanings: [],
  },
  {
    id: "q-med",
    rank: 2,
    priority: "Medium",
    targetType: "decision",
    targetId: "content_provider",
    decisionKey: "content_provider",
    topic: "Content provider",
    question: "Who is supplying the copy?",
    reason: "Missing",
    relatedQuote: null,
    vagueTerms: [],
    hedgedTerms: [],
    possibleMeanings: [],
  },
];

describe("email-composer helpers", () => {
  it("detects the first email address in the request text", () => {
    expect(
      detectFirstEmail("Reach maya@acme.io or backup ops@acme.io anytime.")
    ).toBe("maya@acme.io");
    expect(detectFirstEmail("No email here at all.")).toBe("");
  });

  it("orders selected questions by priority and numbers them sequentially", () => {
    const body = buildClientEmailBody({
      projectTitle: "Northleaf Site",
      selectedQuestions: sampleQuestions,
      shareUrl: "https://example.com/c/abc123",
    });

    const highPos = body.indexOf("1. [High] What is the approved budget?");
    const medPos = body.indexOf("2. [Medium] Who is supplying the copy?");
    const lowPos = body.indexOf("3. [Low] Should newsletter signup ship in phase 1?");

    expect(highPos).toBeGreaterThan(-1);
    expect(medPos).toBeGreaterThan(highPos);
    expect(lowPos).toBeGreaterThan(medPos);
    expect(body).toContain("covers only Unclear and Missing points");
    expect(body).toContain("https://example.com/c/abc123");
  });

  it("omits the link section when no shareUrl is available", () => {
    const body = buildClientEmailBody({
      projectTitle: "Northleaf Site",
      selectedQuestions: [sampleQuestions[1]],
      shareUrl: null,
    });
    expect(body).toContain("1. [High] What is the approved budget?");
    expect(body).not.toContain("/c/");
  });

  it("builds URL-encoded mailto and Gmail compose URLs and flags oversized messages", () => {
    const subject = buildClientEmailSubject("Northleaf & Co.");
    const shortBody = "Hello & welcome\nLine 2";

    const mailto = buildMailtoUrl({
      to: "maya@acme.io",
      subject,
      body: shortBody,
    });
    expect(mailto.tooLong).toBe(false);
    expect(mailto.url).toContain("mailto:maya%40acme.io?subject=");
    expect(mailto.url).toContain(encodeURIComponent("Northleaf & Co."));

    const gmail = buildGmailComposeUrl({
      to: "maya@acme.io",
      subject,
      body: shortBody,
    });
    expect(gmail.tooLong).toBe(false);
    expect(gmail.url).toContain("https://mail.google.com/mail/?view=cm&fs=1&to=maya%40acme.io");

    const hugeBody = "Long question detail. ".repeat(180);
    expect(
      buildMailtoUrl({ to: "a@b.co", subject: "Hi", body: hugeBody }).tooLong
    ).toBe(true);
    expect(
      buildGmailComposeUrl({ to: "a@b.co", subject: "Hi", body: hugeBody }).url
        .length
    ).toBeGreaterThan(MAX_GMAIL_URL_LENGTH);
    expect(MAX_MAILTO_URL_LENGTH).toBeLessThanOrEqual(2000);
  });
});
