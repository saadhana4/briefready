import { NextResponse } from "next/server";
import { z } from "zod";
import { createBriefRecord, createOrRotateClientLink, DatabaseError } from "@/lib/db";
import {
  generateSecretToken,
  getClientLinkTtlHours,
  hashToken,
  resolveBaseUrl,
} from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { AnalysisResult } from "@/lib/types";
import type { BriefDraft, ClientQuestion } from "@/lib/brief-builder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createBriefSchema = z.object({
  analysis: z.record(z.unknown()),
  briefDraft: z.record(z.unknown()),
  questions: z.array(z.record(z.unknown())).max(100),
  createShareLink: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`briefs:create:${ip}`, {
    maxRequests: 20,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many save requests. Please wait a moment.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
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

  const parsed = createBriefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Missing or malformed brief payload.", code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  const analysis = parsed.data.analysis as unknown as AnalysisResult;
  const briefDraft = parsed.data.briefDraft as unknown as BriefDraft;
  const questions = parsed.data.questions as unknown as ClientQuestion[];

  if (
    typeof analysis?.originalRequest !== "string" ||
    typeof analysis?.maskedRequest !== "string" ||
    typeof briefDraft?.projectTitle !== "string"
  ) {
    return NextResponse.json(
      { error: "Incomplete brief payload.", code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  // Separate unguessable owner secret token (stored hashed only).
  const ownerToken = generateSecretToken(32);
  const ownerTokenHash = hashToken(ownerToken);

  try {
    const row = await createBriefRecord({
      title: briefDraft.projectTitle.slice(0, 160),
      originalRequest: analysis.originalRequest,
      maskedRequest: analysis.maskedRequest,
      analysis,
      briefDraft,
      questions,
      ownerTokenHash,
    });

    let shareLink: { url: string; expiresAt: string } | null = null;
    if (parsed.data.createShareLink) {
      const ttlHours = getClientLinkTtlHours();
      const created = await createOrRotateClientLink(row.id, ttlHours);
      const baseUrl = resolveBaseUrl(request);
      shareLink = {
        url: `${baseUrl}/c/${created.token}`,
        expiresAt: created.expiresAt,
      };
    }

    return NextResponse.json(
      {
        briefId: row.id,
        ownerToken,
        shareLink,
        createdAt: row.created_at,
      },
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
      { error: "Unexpected error saving brief.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
