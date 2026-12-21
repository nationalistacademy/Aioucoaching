-- ============================================================================
-- Coaching Management System (CMS) — shared audit fix: UPDATE before-snapshot
--
-- Target: the separate Supabase project created for the coaching ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Status: prepared, NOT applied to the live project. Verified on a throwaway
-- local PostgreSQL 16.2 cluster with cms/supabase/tests/documents_rls.sh
-- (72/72 checks passed). Apply only after owner approval of this specific step.
--
-- Defect fixed:
--   Migration 2's private.fn_audit_row() built one snapshot from the NEW row
--   and wrote it to both `before` and `after` for UPDATE. The previous values
--   were lost on every audited table.
--
-- Behaviour after this migration:
--   INSERT -> before = null,             after = new row
--   UPDATE -> before = old row,          after = new row
--   DELETE -> before = old row,          after = null
--   Secret-like keys are removed from both snapshots as before.
--
-- Scope: replaces only private.fn_audit_row(). Triggers, grants, audit_log
-- rows, action labels and the audit_log constraints are unchanged. Publish,
-- archive and re-publish stay recorded as action = 'update' with the status
-- change visible in before/after.
--
-- Safe to re-run: create or replace keeps the same function identity, so
-- existing audit triggers keep working and no rows or objects are dropped.
-- Rollback: re-apply the function definition from
-- 20261129130000_identity_and_access.sql (restores the previous buggy
-- behaviour; not recommended). No table data is removed by this migration.
-- ============================================================================

begin;

create or replace function private.fn_audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_secret_keys text[] := array[
    'password', 'password_hash', 'token', 'secret', 'api_key',
    'qr_token', 'cnic', 'cnic_image_path', 'refresh_token'
  ];
  v_before jsonb;
  v_after jsonb;
  v_entity_id uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_before := to_jsonb(old) - v_secret_keys;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    v_after := to_jsonb(new) - v_secret_keys;
  end if;

  v_entity_id := nullif(coalesce(v_after, v_before) ->> 'id', '')::uuid;

  insert into public.audit_log (actor_person_id, action, entity_type, entity_id, before, after)
  values (
    private.current_person_id(),
    case tg_op when 'INSERT' then 'insert' when 'UPDATE' then 'update' else 'delete' end,
    tg_table_name,
    v_entity_id,
    v_before,
    v_after
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$fn$;

revoke all on function private.fn_audit_row() from public, anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Verification (automated in cms/supabase/tests/documents_rls.sh):
--   - publish/archive/re-publish audit rows keep before = previous status
--   - creation audit rows keep before = null, after = new row
--   - UPDATE on other audited tables (public.people) records old and new rows
--   - re-applying this migration is clean and adds no audit rows
--   - rollback of the documents migration and re-apply still work
-- ---------------------------------------------------------------------------
