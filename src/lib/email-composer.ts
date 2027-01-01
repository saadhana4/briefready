import type { ClientQuestion, QuestionPriority } from "./brief-builder";

export const MAX_MAILTO_URL_LENGTH = 1800;
export const MAX_GMAIL_URL_LENGTH = 1800;

const FIRST_EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

/**
 * Browser-only helper: detects the first email address in the raw request text
 * to prefill the client email field. Never logs, stores, or transmits it.
 */
export function detectFirstEmail(text: string | null | undefined): string {
  if (!text) return "";
  const match = text.match(FIRST_EMAIL_REGEX);
  return match ? match[0] : "";
}

export function sortQuestionsByPriority(
  questions: ClientQuestion[]
): ClientQuestion[] {
  return [...questions].sort((a, b) => {
    const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (diff !== 0) return diff;
    return a.rank - b.rank;
  });
}

export function buildClientEmailSubject(projectTitle: string): string {
  const cleanTitle = projectTitle.trim() || "your project";
  return `Quick clarifications for ${cleanTitle}`;
}

export function buildClientEmailBody(params: {
  projectTitle: string;
  selectedQuestions: ClientQuestion[];
  shareUrl: string | null;
}): string {
  const ordered = sortQuestionsByPriority(params.selectedQuestions);
  const title = params.projectTitle.trim() || "your project";

  const lines: string[] = [
    "Hi,",
    "",
    `Before we finalize the brief for ${title}, could you clarify the points below?`,
    "",
  ];

  ordered.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.priority}] ${q.question}`);
    if (q.relatedQuote) {
      lines.push(`   Reference: "${q.relatedQuote}"`);
    }
    if (idx < ordered.length - 1) {
      lines.push("");
    }
  });

  if (params.shareUrl) {
    lines.push(
      "",
      "You can also reply directly using this link (no login required — it covers only Unclear and Missing points):",
      params.shareUrl
    );
  }

  lines.push("", "Thanks,");
  return lines.join("\n");
}

export function buildMailtoUrl(params: {
  to: string;
  subject: string;
  body: string;
}): { url: string; tooLong: boolean } {
  const recipient = encodeURIComponent(params.to.trim());
  const subject = encodeURIComponent(params.subject);
  const body = encodeURIComponent(params.body);
  const url = `mailto:${recipient}?subject=${subject}&body=${body}`;
  return { url, tooLong: url.length > MAX_MAILTO_URL_LENGTH };
}

export function buildGmailComposeUrl(params: {
  to: string;
  subject: string;
  body: string;
}): { url: string; tooLong: boolean } {
  const recipient = encodeURIComponent(params.to.trim());
  const subject = encodeURIComponent(params.subject);
  const body = encodeURIComponent(params.body);
  const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${recipient}&su=${subject}&body=${body}`;
  return { url, tooLong: url.length > MAX_GMAIL_URL_LENGTH };
}
