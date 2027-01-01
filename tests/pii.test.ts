import { afterEach, describe, expect, it, vi } from "vitest";
import { maskSensitiveData } from "@/lib/pii";
import { analyseWithGemini } from "@/lib/gemini";

describe("maskSensitiveData", () => {
  it("masks repeated emails consistently and counts unique emails", () => {
    const input =
      "Email maya@example.com or reach out to Maya@example.com and ops@acme.io.";
    const result = maskSensitiveData(input);

    expect(result.summary.emailCount).toBe(2);
    expect(result.maskedText).not.toContain("maya@example.com");
    expect(result.maskedText).not.toContain("ops@acme.io");
    expect(result.maskedText).toContain("[EMAIL_1]");
    expect(result.maskedText).toContain("[EMAIL_2]");
  });

  it("masks international and formatted phone numbers", () => {
    const input =
      "Call me on +1 (415) 555-0194 or backup 415.555.0199 before launch.";
    const result = maskSensitiveData(input);

    expect(result.summary.phoneCount).toBe(2);
    expect(result.maskedText).not.toContain("555-0194");
    expect(result.maskedText).not.toContain("555.0199");
    expect(result.maskedText).toContain("[PHONE_1]");
    expect(result.maskedText).toContain("[PHONE_2]");
  });

  it("masks plain 10-digit Indian mobile numbers", () => {
    const result = maskSensitiveData("Call me on 9876543210");
    expect(result.summary.phoneCount).toBe(1);
    expect(result.maskedText).toBe("Call me on [PHONE_1]");
  });

  it("masks +91 formats and spaced or hyphenated numbers", () => {
    const samples = [
      "Reach me at +91 9876543210",
      "Reach me at +91-98765-43210",
      "Reach me at +919876543210",
      "Reach me at +91 98765 43210",
      "Reach me at 98765 43210",
      "Reach me at 98765-43210",
      "Reach me at 987-654-3210",
      "Reach me at 09876543210",
    ];
    for (const sample of samples) {
      const result = maskSensitiveData(sample);
      expect(result.summary.phoneCount, `Failed on: ${sample}`).toBe(1);
      expect(result.maskedText, `Failed on: ${sample}`).toContain("[PHONE_1]");
      expect(result.maskedText, `Failed on: ${sample}`).not.toContain("43210");
    }
  });

  it("deduplicates the same Indian number across +91 and plain formats", () => {
    const input = "Primary: 9876543210, WhatsApp: +91 98765-43210.";
    const result = maskSensitiveData(input);
    expect(result.summary.phoneCount).toBe(1);
    expect(result.maskedText).toBe("Primary: [PHONE_1], WhatsApp: [PHONE_1].");
  });

  it("does not mask dates, prices, or budgets", () => {
    const input =
      "Launch on 2027-03-15 (or 15/03/2027, 15-03-2027). Budget is $12,500 USD, ₹50,000, Rs. 1,50,000, INR 750000, or budget 8000000000 max.";
    const result = maskSensitiveData(input);

    expect(result.summary.emailCount).toBe(0);
    expect(result.summary.phoneCount).toBe(0);
    expect(result.maskedText).toBe(input);
  });

  it("does not mask large comma-formatted prices or budgets", () => {
    const input = "Estimated cost 1,50,000/- or $12,500 or ₹10,00,000.";
    const result = maskSensitiveData(input);
    expect(result.summary.phoneCount).toBe(0);
    expect(result.maskedText).toBe(input);
  });
});

describe("Gemini payload masking integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("sends [PHONE_1] and never the raw Indian mobile number to Gemini", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-flash");

    let capturedBody = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        capturedBody = String(init?.body ?? "");
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        projectTitle: "Test",
                        items: [],
                        decisions: [],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    const { maskedText } = maskSensitiveData(
      "We need a website. Call me on 9876543210."
    );
    await analyseWithGemini(maskedText);

    expect(capturedBody).toContain("[PHONE_1]");
    expect(capturedBody).not.toContain("9876543210");
  });
});
