-- ============================================================================
-- College Management System (CMS) — Part F step 1: foundation
--
-- Target: the separate Supabase project created for the college ERP on
-- 2026-11-29 (project name "cms"). This schema belongs to the college system
-- and must NEVER be applied to the AIOU Coaching LMS project, whose migrations
-- live in /supabase/migrations.
--
-- Creates:
--   1. the extensions the schema depends on (pgcrypto, pg_trgm)
--   2. the `private` schema, unreachable from `anon`
--   3. private.set_updated_at(), the shared updated_at trigger
--   4. public.audit_log: append-only, RLS enabled, no client write path
--
-- Deferred to the next migration on purpose, because they depend on
-- public.people / public.profiles which do not exist yet:
--   * audit_log.actor_person_id foreign key
--   * private.fn_audit_row() and the admin SELECT policy on audit_log
-- Until then audit_log denies every client read, which fails closed.
--
-- Safe to re-run: every statement is `if not exists` or `create or replace`,
-- and nothing here drops or truncates data.
-- Apply either as one transaction in the Supabase SQL editor, or with
-- `npx supabase db push` from cms/ once the project is linked.
-- ============================================================================

begin;

-- Supabase already ships an `extensions` schema; this keeps the file runnable
-- on a plain local PostgreSQL instance used for review.
create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- 2. private schema
-- ---------------------------------------------------------------------------
-- Helper functions and security-definer routines live here. Tables never do.
-- `authenticated` needs USAGE because RLS policy expressions call these
-- functions as the querying user; `anon` must never reach them.

create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
grant usage on schema private to authenticated;

comment on schema private is
  'CMS helper functions and security-definer routines. No tables. anon has no access.';

-- ---------------------------------------------------------------------------
-- 3. shared updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  new.updated_at := now();
  return new;
end;
$fn$;

-- Trigger functions are invoked by the trigger machinery, so no client role
-- needs EXECUTE. Only the role that runs the migrations creates the triggers.
revoke all on function private.set_updated_at() from public;
revoke all on function private.set_updated_at() from anon;
revoke all on function private.set_updated_at() from authenticated;

-- ---------------------------------------------------------------------------
-- 4. audit_log (append-only)
-- ---------------------------------------------------------------------------
-- `before` / `after` hold a whitelisted jsonb snapshot of the row, never
-- passwords, tokens or QR plaintext. The FK to people arrives with migration 2.

create table if not exists public.audit_log (
  id              uuid primary key default gen_random_uuid(),
  actor_person_id uuid,
  action          text not null,
  entity_type     text not null,
  entity_id       uuid,
  reason          text,
  before          jsonb,
  after           jsonb,
  created_at      timestamptz not null default now(),
  constraint audit_log_action_check check (
    action in ('insert', 'update', 'delete', 'login', 'export', 'publish', 'reverse')
  ),
  constraint audit_log_entity_type_check check (
    length(btrim(entity_type)) between 2 and 80
  ),
  constraint audit_log_reason_check check (
    reason is null or length(btrim(reason)) between 3 and 500
  )
);

comment on table public.audit_log is
  'Append-only audit trail. Written only by private.fn_audit_row(); no client INSERT/UPDATE/DELETE.';

create index if not exists audit_log_entity_idx
  on public.audit_log (entity_type, entity_id, created_at desc);
create index if not exists audit_log_actor_idx
  on public.audit_log (actor_person_id, created_at desc);
create index if not exists audit_log_created_at_idx
  on public.audit_log (created_at);

alter table public.audit_log enable row level security;

-- Supabase grants ALL on new public tables to anon/authenticated by default;
-- take it back explicitly so a missing policy can never mean "allowed".
revoke all on table public.audit_log from anon;
revoke all on table public.audit_log from authenticated;

commit;
