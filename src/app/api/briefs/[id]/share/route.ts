import { NextResponse } from "next/server";
import { createOrRotateClientLink, DatabaseError, getBriefById } from "@/lib/db";
import {
  extractOwnerToken,
  getClientLinkTtlHours,
  resolveBaseUrl,
  verifyTokenHash,
} from "@/lib/security";
import { uuidSchema } from "@/lib/schemas";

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

    const ttlHours = getClientLinkTtlHours();
    const created = await createOrRotateClientLink(brief.id, ttlHours);
    const baseUrl = resolveBaseUrl(request);

    return NextResponse.json(
      {
        url: `${baseUrl}/c/${created.token}`,
        expiresAt: created.expiresAt,
        ttlHours,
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
      { error: "Unexpected error creating share link.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
