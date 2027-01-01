-- BriefReady Supabase Postgres Schema
-- Run this SQL in your Supabase project's SQL Editor.
-- Security model:
--   * Browser code NEVER accesses the database directly.
--   * Row Level Security (RLS) is enabled on all tables with NO anon/authenticated policies.
--   * Only server route handlers using SUPABASE_SERVICE_ROLE_KEY read/write data.
--   * Owner secret tokens and client link tokens are stored ONLY as SHA-256 hashes.

create extension if not exists "pgcrypto";

create table if not exists public.briefs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  original_request text not null,
  masked_request text not null,
  analysis_json jsonb not null,
  brief_draft_json jsonb not null,
  questions_json jsonb not null,
  owner_token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_links (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.client_answers (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs(id) on delete cascade,
  client_link_id uuid not null references public.client_links(id) on delete cascade,
  question_id text not null,
  selected_meaning text,
  custom_answer text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_client_links_token_hash
  on public.client_links(token_hash);

create index if not exists idx_client_links_brief_id
  on public.client_links(brief_id);

create index if not exists idx_client_answers_brief_status
  on public.client_answers(brief_id, status);

create index if not exists idx_client_answers_link_id
  on public.client_answers(client_link_id);

-- Lock down all tables from direct browser / anon / authenticated access
alter table public.briefs enable row level security;
alter table public.client_links enable row level security;
alter table public.client_answers enable row level security;

revoke all on table public.briefs from anon, authenticated;
revoke all on table public.client_links from anon, authenticated;
revoke all on table public.client_answers from anon, authenticated;
