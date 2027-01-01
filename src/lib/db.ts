import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AnalysisResult } from "./types";
import type { BriefDraft, ClientQuestion } from "./brief-builder";
import type { StoredClientAnswer } from "./answer-diff";
import { generateSecretToken, hashToken } from "./security";

export class DatabaseError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "DatabaseError";
    this.status = status;
    this.code = code;
  }
}

export interface BriefRow {
  id: string;
  title: string;
  original_request: string;
  masked_request: string;
  analysis_json: AnalysisResult;
  brief_draft_json: BriefDraft;
  questions_json: ClientQuestion[];
  owner_token_hash: string;
  created_at: string;
  updated_at: string;
}

export interface ClientLinkRow {
  id: string;
  brief_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  submitted_at: string | null;
  created_at: string;
}

function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new DatabaseError(
      "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local (see supabase/schema.sql) to enable saved briefs and client answer links.",
      503,
      "MISSING_DB_CONFIG"
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function createBriefRecord(params: {
  title: string;
  originalRequest: string;
  maskedRequest: string;
  analysis: AnalysisResult;
  briefDraft: BriefDraft;
  questions: ClientQuestion[];
  ownerTokenHash: string;
}): Promise<BriefRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("briefs")
    .insert({
      title: params.title,
      original_request: params.originalRequest,
      masked_request: params.maskedRequest,
      analysis_json: params.analysis,
      brief_draft_json: params.briefDraft,
      questions_json: params.questions,
      owner_token_hash: params.ownerTokenHash,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseError(
      "Could not save brief to Supabase. Verify the SQL schema in supabase/schema.sql has been applied.",
      502,
      "DB_INSERT_FAILED"
    );
  }
  return data as BriefRow;
}

export async function getBriefById(briefId: string): Promise<BriefRow | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("id", briefId)
    .maybeSingle();

  if (error) {
    throw new DatabaseError(
      "Could not read brief from Supabase.",
      502,
      "DB_READ_FAILED"
    );
  }
  return (data as BriefRow | null) ?? null;
}

export async function updateBriefRecord(
  briefId: string,
  updates: {
    briefDraft?: BriefDraft;
    analysis?: AnalysisResult;
    questions?: ClientQuestion[];
    title?: string;
  }
): Promise<BriefRow> {
  const supabase = getSupabaseAdmin();
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.briefDraft) payload.brief_draft_json = updates.briefDraft;
  if (updates.analysis) payload.analysis_json = updates.analysis;
  if (updates.questions) payload.questions_json = updates.questions;
  if (updates.title) payload.title = updates.title;

  const { data, error } = await supabase
    .from("briefs")
    .update(payload)
    .eq("id", briefId)
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseError(
      "Could not update brief in Supabase.",
      502,
      "DB_UPDATE_FAILED"
    );
  }
  return data as BriefRow;
}

export async function createOrRotateClientLink(
  briefId: string,
  ttlHours: number
): Promise<{ token: string; expiresAt: string; linkId: string }> {
  const supabase = getSupabaseAdmin();

  // Revoke any previously active links for this brief so old URLs stop working.
  await supabase
    .from("client_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("brief_id", briefId)
    .is("revoked_at", null);

  const token = generateSecretToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() + ttlHours * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("client_links")
    .insert({
      brief_id: briefId,
      token_hash: tokenHash,
      expires_at: expiresAt,
    })
    .select("id, expires_at")
    .single();

  if (error || !data) {
    throw new DatabaseError(
      "Could not create client answer link.",
      502,
      "DB_LINK_FAILED"
    );
  }

  return { token, expiresAt: data.expires_at, linkId: data.id };
}

export async function getActiveLinkInfo(briefId: string): Promise<{
  expiresAt: string;
  submittedAt: string | null;
} | null> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("client_links")
    .select("expires_at, submitted_at")
    .eq("brief_id", briefId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return { expiresAt: data.expires_at, submittedAt: data.submitted_at };
}

export interface PublicClientQuestion {
  id: string;
  rank: number;
  topic: string;
  question: string;
  relatedQuote: string | null;
  possibleMeanings: string[];
}

export interface ClientLinkView {
  projectTitle: string;
  expiresAt: string;
  alreadySubmitted: boolean;
  questions: PublicClientQuestion[];
}

export async function lookupClientLink(clientToken: string): Promise<{
  link: ClientLinkRow;
  brief: BriefRow;
}> {
  const supabase = getSupabaseAdmin();
  const tokenHash = hashToken(clientToken);

  const { data: linkData, error: linkError } = await supabase
    .from("client_links")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (linkError) {
    throw new DatabaseError(
      "Could not validate client link.",
      502,
      "DB_READ_FAILED"
    );
  }

  if (!linkData) {
    throw new DatabaseError(
      "This client answer link is invalid or does not exist.",
      404,
      "LINK_NOT_FOUND"
    );
  }

  const link = linkData as ClientLinkRow;
  if (link.revoked_at) {
    throw new DatabaseError(
      "This client answer link has been revoked and replaced by a newer link.",
      410,
      "LINK_REVOKED"
    );
  }

  if (new Date(link.expires_at).getTime() <= Date.now()) {
    throw new DatabaseError(
      "This client answer link has expired. Ask the project owner for a fresh link.",
      410,
      "LINK_EXPIRED"
    );
  }

  const brief = await getBriefById(link.brief_id);
  if (!brief) {
    throw new DatabaseError(
      "The associated project brief could not be found.",
      404,
      "BRIEF_NOT_FOUND"
    );
  }

  return { link, brief };
}

export function buildPublicClientView(
  link: ClientLinkRow,
  brief: BriefRow
): ClientLinkView {
  // Strictly expose ONLY questions and related quotes — never originalRequest,
  // internal analysis, owner tokens, or other metadata.
  const questions: PublicClientQuestion[] = (brief.questions_json ?? []).map(
    (q) => ({
      id: q.id,
      rank: q.rank,
      topic: q.topic,
      question: q.question,
      relatedQuote: q.relatedQuote,
      possibleMeanings: q.possibleMeanings.slice(0, 3),
    })
  );

  return {
    projectTitle: brief.title,
    expiresAt: link.expires_at,
    alreadySubmitted: Boolean(link.submitted_at),
    questions,
  };
}

export async function saveClientAnswers(params: {
  briefId: string;
  linkId: string;
  answers: Array<{
    questionId: string;
    selectedMeaning: string | null;
    customAnswer: string | null;
  }>;
}): Promise<void> {
  const supabase = getSupabaseAdmin();

  const rows = params.answers.map((a) => ({
    brief_id: params.briefId,
    client_link_id: params.linkId,
    question_id: a.questionId,
    selected_meaning: a.selectedMeaning,
    custom_answer: a.customAnswer,
    status: "pending" as const,
  }));

  const { error: insertError } = await supabase
    .from("client_answers")
    .insert(rows);

  if (insertError) {
    throw new DatabaseError(
      "Could not record your answers. Please try again.",
      502,
      "DB_INSERT_FAILED"
    );
  }

  await supabase
    .from("client_links")
    .update({ submitted_at: new Date().toISOString() })
    .eq("id", params.linkId);
}

export async function listClientAnswers(
  briefId: string
): Promise<StoredClientAnswer[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("client_answers")
    .select("*")
    .eq("brief_id", briefId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new DatabaseError(
      "Could not fetch client answers.",
      502,
      "DB_READ_FAILED"
    );
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    questionId: row.question_id as string,
    selectedMeaning: (row.selected_meaning as string | null) ?? null,
    customAnswer: (row.custom_answer as string | null) ?? null,
    status: row.status as "pending" | "accepted" | "rejected",
    createdAt: row.created_at as string,
    reviewedAt: (row.reviewed_at as string | null) ?? null,
  }));
}

export async function markAnswersReviewed(
  answerIds: string[],
  status: "accepted" | "rejected"
): Promise<void> {
  if (answerIds.length === 0) return;
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("client_answers")
    .update({
      status,
      reviewed_at: new Date().toISOString(),
    })
    .in("id", answerIds);

  if (error) {
    throw new DatabaseError(
      "Could not update review status for client answers.",
      502,
      "DB_UPDATE_FAILED"
    );
  }
}
