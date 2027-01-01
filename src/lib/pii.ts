import type { MaskingSummary } from "./types";

export interface MaskResult {
  maskedText: string;
  summary: MaskingSummary;
}

// Standard email pattern avoiding trailing sentence punctuation.
const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Phone pattern supporting:
// 1. +91 / 91 / 0 prefixed Indian mobile numbers (with optional spaces/hyphens/dots)
// 2. Plain 10-digit Indian mobile numbers (starting with 6-9) and spaced/hyphenated splits (5-5, 3-3-4, 4-3-3)
// 3. International & formatted numbers (e.g. +1 (415) 555-0194, 415.555.0199)
// Guards against matching word characters, paths, or currency symbols immediately before the number.
const PHONE_REGEX =
  /(?<![\w/$€£¥₹.,])(?:\+?91[\s.-]?|0[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}(?![\w.,]\d)(?!\w)|(?<![\w/$€£¥₹.,])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]?\d{3,4}(?!\w)|(?<![\w/$€£¥₹.,])\+\d{8,15}(?!\w)/g;

const DATE_REGEX = /^(?:\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})$/;

// Rejects numbers preceded by currency symbols/codes or budget/price wording (unless explicitly prefixed with "+").
const PRICE_OR_BUDGET_PREFIX_REGEX =
  /(?:[$€£¥₹]|\b(?:rs\.?|inr|usd|eur|gbp|budget|price|cost|fee|quote|rate|total)\s*(?:is|of|around|approx\.?|about|:|=|-)?\s*)$/i;

function isLikelyPhoneNumber(candidate: string, fullText: string, offset: number): boolean {
  const trimmed = candidate.trim();
  if (DATE_REGEX.test(trimmed)) return false;

  const digits = trimmed.replace(/\D/g, "");
  // Real phone numbers almost always contain 7–15 digits.
  if (digits.length < 7 || digits.length > 15) return false;

  // Reject unprefixed values immediately following currency/budget indicators.
  if (!trimmed.startsWith("+")) {
    const prefix = fullText.slice(Math.max(0, offset - 24), offset);
    if (PRICE_OR_BUDGET_PREFIX_REGEX.test(prefix)) {
      return false;
    }
    // Reject trailing currency suffix such as "9876543210 USD" or "9876543210/-".
    const suffix = fullText.slice(offset + candidate.length, offset + candidate.length + 6);
    if (/^(?:\/-|\s*(?:inr|usd|eur|gbp|rs\.?)\b)/i.test(suffix)) {
      return false;
    }
  }

  return true;
}

function normalizePhoneKey(match: string): string {
  const digits = match.replace(/\D/g, "");
  // Treat +91 / 91 / 0 prefixed Indian mobile variants of the same number as identical.
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0") && /^[6-9]/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  return digits;
}

/**
 * Masks email addresses and phone numbers with stable placeholders before
 * sending client request text to an external AI provider.
 */
export function maskSensitiveData(input: string): MaskResult {
  let emailCount = 0;
  let phoneCount = 0;

  const emailMap = new Map<string, string>();
  const phoneMap = new Map<string, string>();

  const afterEmails = input.replace(EMAIL_REGEX, (match) => {
    const key = match.toLowerCase();
    const existing = emailMap.get(key);
    if (existing) return existing;
    emailCount += 1;
    const token = `[EMAIL_${emailCount}]`;
    emailMap.set(key, token);
    return token;
  });

  const maskedText = afterEmails.replace(PHONE_REGEX, (match, offset: number) => {
    if (!isLikelyPhoneNumber(match, afterEmails, offset)) return match;
    const normalized = normalizePhoneKey(match);
    const existing = phoneMap.get(normalized);
    if (existing) return existing;
    phoneCount += 1;
    const token = `[PHONE_${phoneCount}]`;
    phoneMap.set(normalized, token);
    return token;
  });

  return {
    maskedText,
    summary: { emailCount, phoneCount },
  };
}
