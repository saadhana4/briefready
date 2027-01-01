import { NextResponse } from "next/server";
import { analyseRequestSchema } from "@/lib/schemas";
import { maskSensitiveData } from "@/lib/pii";
import { analyseWithGemini, GeminiError } from "@/lib/gemini";
import { buildVerifiedAnalysis } from "@/lib/labelling";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ANALYSE_MAX_REQUESTS = 10;
const ANALYSE_WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const limit = checkRateLimit(`analyse:${clientIp}`, {
    maxRequests: ANALYSE_MAX_REQUESTS,
    windowMs: ANALYSE_WINDOW_MS,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSeconds} seconds before analysing another request.`,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_JSON" },
      { status: 400 }
    );
  }

  const parsed = analyseRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json(
      { error: firstIssue, code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  const originalRequest = parsed.data.text;
  const { maskedText, summary: masking } = maskSensitiveData(originalRequest);

  try {
    const { data, model } = await analyseWithGemini(maskedText);
    const analysis = buildVerifiedAnalysis({
      aiOutput: data,
      originalRequest,
      maskedRequest: maskedText,
      masking,
      modelUsed: model,
    });

    return NextResponse.json(analysis, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (error) {
    if (error instanceof GeminiError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      {
        error: "An unexpected server error occurred while analysing the request.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
