import { NextResponse } from "next/server";
import {
  DatabaseError,
  getBriefById,
  listClientAnswers,
  markAnswersReviewed,
  updateBriefRecord,
} from "@/lib/db";
import { applyAcceptedAnswers } from "@/lib/answer-diff";
import { extractOwnerToken, verifyTokenHash } from "@/lib/security";
import { reviewAnswersRequestSchema, uuidSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid brief ID." }, { status: 400 });
  }

  const ownerToken = extractOwnerToken(request);
  if (!ownerToken) {
    return NextResponse.json(
      { error: "Missing owner secret token.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reviewAnswersRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review decisions payload.", code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  try {
    const brief = await getBriefById(id);
    if (!brief) {
      return NextResponse.json({ error: "Brief not found." }, { status: 404 });
    }
    if (!verifyTokenHash(ownerToken, brief.owner_token_hash)) {
      return NextResponse.json(
        { error: "Invalid owner secret token.", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const allAnswers = await listClientAnswers(brief.id);
    const pendingMap = new Map(
      allAnswers.filter((a) => a.status === "pending").map((a) => [a.id, a])
    );

    const acceptedIds: string[] = [];
    const rejectedIds: string[] = [];
    for (const d of parsed.data.decisions) {
      if (!pendingMap.has(d.answerId)) continue;
      if (d.action === "accept") acceptedIds.push(d.answerId);
      if (d.action === "reject") rejectedIds.push(d.answerId);
    }

    const acceptedAnswers = acceptedIds
      .map((answerId) => pendingMap.get(answerId))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    const { updatedDraft, updatedAnalysis, changes } = applyAcceptedAnswers({
      draft: brief.brief_draft_json,
      analysis: brief.analysis_json,
      questions: brief.questions_json,
      acceptedAnswers,
    });

    await Promise.all([
      markAnswersReviewed(acceptedIds, "accepted"),
      markAnswersReviewed(rejectedIds, "rejected"),
      updateBriefRecord(brief.id, {
        briefDraft: updatedDraft,
        analysis: updatedAnalysis,
      }),
    ]);

    const refreshedAnswers = await listClientAnswers(brief.id);

    return NextResponse.json(
      {
        briefDraft: updatedDraft,
        analysis: updatedAnalysis,
        answers: refreshedAnswers,
        changes,
        acceptedCount: acceptedIds.length,
        rejectedCount: rejectedIds.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof DatabaseError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error applying answer review.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
