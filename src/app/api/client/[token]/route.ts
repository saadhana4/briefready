import { NextResponse } from "next/server";
import {
  buildPublicClientView,
  DatabaseError,
  lookupClientLink,
  saveClientAnswers,
} from "@/lib/db";
import { submitClientAnswersSchema } from "@/lib/schemas";
import { SOMETHING_ELSE_VALUE } from "@/lib/answer-diff";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`client:get:${ip}`, {
    maxRequests: 40,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { token } = await context.params;
  if (!token || token.length < 20) {
    return NextResponse.json(
      { error: "Invalid client answer link.", code: "LINK_NOT_FOUND" },
      { status: 404 }
    );
  }

  try {
    const { link, brief } = await lookupClientLink(token);
    return NextResponse.json(buildPublicClientView(link, brief), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof DatabaseError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Could not load client questions.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`client:post:${ip}`, {
    maxRequests: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a moment.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { token } = await context.params;
  if (!token || token.length < 20) {
    return NextResponse.json(
      { error: "Invalid client answer link.", code: "LINK_NOT_FOUND" },
      { status: 404 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body.", code: "BAD_JSON" },
      { status: 400 }
    );
  }

  const parsed = submitClientAnswersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid answer submission.",
        code: "INVALID_INPUT",
      },
      { status: 400 }
    );
  }

  try {
    const { link, brief } = await lookupClientLink(token);
    if (link.submitted_at) {
      return NextResponse.json(
        {
          error: "Answers have already been submitted through this link.",
          code: "ALREADY_SUBMITTED",
        },
        { status: 409 }
      );
    }

    const questionMap = new Map(
      (brief.questions_json ?? []).map((q) => [q.id, q])
    );

    const sanitizedAnswers: Array<{
      questionId: string;
      selectedMeaning: string | null;
      customAnswer: string | null;
    }> = [];

    for (const raw of parsed.data.answers) {
      const q = questionMap.get(raw.questionId);
      if (!q) continue;

      const selected = raw.selectedMeaning?.trim() || null;
      const custom = raw.customAnswer?.trim() || null;

      if (q.possibleMeanings.length >= 2) {
        if (!selected) continue;
        if (selected === SOMETHING_ELSE_VALUE) {
          if (!custom) {
            return NextResponse.json(
              {
                error: `Please enter your meaning for "${q.topic}" when selecting "Something else".`,
                code: "MISSING_CUSTOM_ANSWER",
              },
              { status: 400 }
            );
          }
          sanitizedAnswers.push({
            questionId: q.id,
            selectedMeaning: SOMETHING_ELSE_VALUE,
            customAnswer: custom,
          });
        } else {
          if (!q.possibleMeanings.includes(selected)) {
            return NextResponse.json(
              {
                error: `Invalid choice submitted for "${q.topic}".`,
                code: "INVALID_CHOICE",
              },
              { status: 400 }
            );
          }
          sanitizedAnswers.push({
            questionId: q.id,
            selectedMeaning: selected,
            customAnswer: custom,
          });
        }
      } else if (custom) {
        sanitizedAnswers.push({
          questionId: q.id,
          selectedMeaning: null,
          customAnswer: custom,
        });
      }
    }

    if (sanitizedAnswers.length === 0) {
      return NextResponse.json(
        {
          error: "Please answer at least one question before submitting.",
          code: "EMPTY_ANSWERS",
        },
        { status: 400 }
      );
    }

    await saveClientAnswers({
      briefId: brief.id,
      linkId: link.id,
      answers: sanitizedAnswers,
    });

    return NextResponse.json(
      { ok: true, count: sanitizedAnswers.length },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof DatabaseError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error submitting answers.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
