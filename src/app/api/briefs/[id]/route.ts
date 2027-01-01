import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DatabaseError,
  getActiveLinkInfo,
  getBriefById,
  listClientAnswers,
  updateBriefRecord,
} from "@/lib/db";
import { extractOwnerToken, verifyTokenHash } from "@/lib/security";
import { uuidSchema } from "@/lib/schemas";
import type { BriefDraft } from "@/lib/brief-builder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchBriefSchema = z.object({
  briefDraft: z.record(z.unknown()),
});

export async function GET(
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

  try {
    const brief = await getBriefById(id);
    if (!brief) {
      return NextResponse.json(
        { error: "Brief not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    if (!verifyTokenHash(ownerToken, brief.owner_token_hash)) {
      return NextResponse.json(
        { error: "Invalid owner secret token.", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const [answers, activeLink] = await Promise.all([
      listClientAnswers(brief.id),
      getActiveLinkInfo(brief.id),
    ]);

    return NextResponse.json(
      {
        briefId: brief.id,
        title: brief.title,
        analysis: brief.analysis_json,
        briefDraft: brief.brief_draft_json,
        questions: brief.questions_json,
        answers,
        activeLink,
        updatedAt: brief.updated_at,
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
      { error: "Unexpected error loading brief.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

  const parsed = patchBriefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid brief draft payload." }, { status: 400 });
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

    const nextDraft = parsed.data.briefDraft as unknown as BriefDraft;
    const updated = await updateBriefRecord(id, {
      briefDraft: nextDraft,
      title:
        typeof nextDraft.projectTitle === "string"
          ? nextDraft.projectTitle.slice(0, 160)
          : undefined,
    });

    return NextResponse.json(
      {
        briefId: updated.id,
        briefDraft: updated.brief_draft_json,
        updatedAt: updated.updated_at,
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
      { error: "Unexpected error updating brief.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
