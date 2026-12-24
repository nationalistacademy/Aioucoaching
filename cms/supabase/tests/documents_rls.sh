#!/usr/bin/env bash
# Throwaway local PostgreSQL harness for the CMS documents migration RLS.
# It never connects to the live CMS Supabase project.
#
# Requirements: PostgreSQL binaries (initdb, pg_ctl, psql). Set PGBASE to a
# directory containing bin/, lib/ and share/ (for example a pgserver install),
# or leave it unset to use local system binaries.
#
# Usage: bash cms/supabase/tests/documents_rls.sh
set -uo pipefail
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
if [ -z "${PGBASE:-}" ]; then
  if [ -d /tmp/pgtest ]; then
    PGBASE=$(/tmp/pgtest/bin/python -c 'import pgserver,os;print(os.path.join(os.path.dirname(pgserver.__file__),"pginstall"))')
  else
    PGBASE=""
  fi
fi
if [ -n "$PGBASE" ]; then
  export LD_LIBRARY_PATH="$PGBASE/lib:${LD_LIBRARY_PATH:-}"
  PGBIN="$PGBASE/bin"
else
  PGBIN=$(dirname "$(command -v initdb)")
fi
DATA=$(mktemp -d /tmp/pgcms-data.XXXXXX)
SOCK=$(mktemp -d /tmp/pgcms-sock.XXXXXX)
PORT=${PGPORT_TEST:-55432}
"$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 >/tmp/pgcms-initdb.log 2>&1 || { echo "INITDB FAILED"; tail -5 /tmp/pgcms-initdb.log; exit 1; }
"$PGBIN/pg_ctl" -D "$DATA" -o "-k $SOCK -p $PORT -c listen_addresses=''" -l /tmp/pgcms.log start >/dev/null || { echo "START FAILED"; tail -10 /tmp/pgcms.log; exit 1; }
cleanup() { "$PGBIN/pg_ctl" -D "$DATA" stop -m immediate >/dev/null 2>&1; rm -rf "$DATA" "$SOCK"; }
trap cleanup EXIT

PSQL=("$PGBIN/psql" -h "$SOCK" -p "$PORT" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)
echo "== PostgreSQL version =="
"${PSQL[@]}" -At -c "select version();" | cut -d' ' -f1-2

echo "== Emulate Supabase roles and default grants =="
"${PSQL[@]}" <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
SQL

for f in \
  20261129120000_foundation.sql \
  20261129130000_identity_and_access.sql \
  20261129140000_academic_structure.sql \
  20261220000000_documents.sql \
  20261221000000_audit_before_snapshot_fix.sql; do
  echo "== Apply $f =="
  "${PSQL[@]}" -f "$REPO/cms/supabase/migrations/$f" >/tmp/apply.log 2>&1 || { echo "APPLY FAILED: $f"; cat /tmp/apply.log; exit 1; }
done

echo "== Seed test identities and documents (as superuser) =="
"${PSQL[@]}" <<'SQL'
insert into auth.users (id) values
 ('11111111-1111-1111-1111-111111111111'),
 ('22222222-2222-2222-2222-222222222222'),
 ('33333333-3333-3333-3333-333333333333'),
 ('44444444-4444-4444-4444-444444444444'),
 ('55555555-5555-5555-5555-555555555555'),
 ('66666666-6666-6666-6666-666666666666'),
 ('77777777-7777-7777-7777-777777777777');

insert into public.people (id, person_type, full_name, email, status) values
 ('11111111-1111-1111-1111-111111111111','staff','Admin User','admin@example.test','active'),
 ('22222222-2222-2222-2222-222222222222','staff','Principal User','principal@example.test','active'),
 ('33333333-3333-3333-3333-333333333333','staff','Teacher One','teacher1@example.test','active'),
 ('44444444-4444-4444-4444-444444444444','staff','Teacher Two','teacher2@example.test','active'),
 ('55555555-5555-5555-5555-555555555555','student','Student One','student1@example.test','active'),
 ('66666666-6666-6666-6666-666666666666','parent','Parent One','parent1@example.test','active'),
 ('77777777-7777-7777-7777-777777777777','staff','Coordinator User','coordinator@example.test','active');

insert into public.profiles (id, email, person_id, status) values
 ('11111111-1111-1111-1111-111111111111','admin@example.test','11111111-1111-1111-1111-111111111111','active'),
 ('22222222-2222-2222-2222-222222222222','principal@example.test','22222222-2222-2222-2222-222222222222','active'),
 ('33333333-3333-3333-3333-333333333333','teacher1@example.test','33333333-3333-3333-3333-333333333333','active'),
 ('44444444-4444-4444-4444-444444444444','teacher2@example.test','44444444-4444-4444-4444-444444444444','active'),
 ('55555555-5555-5555-5555-555555555555','student1@example.test','55555555-5555-5555-5555-555555555555','active'),
 ('66666666-6666-6666-6666-666666666666','parent1@example.test','66666666-6666-6666-6666-666666666666','active'),
 ('77777777-7777-7777-7777-777777777777','coordinator@example.test','77777777-7777-7777-7777-777777777777','active');

insert into public.person_roles (person_id, role, scope_type, granted_by) values
 ('11111111-1111-1111-1111-111111111111','admin','institution','22222222-2222-2222-2222-222222222222'),
 ('22222222-2222-2222-2222-222222222222','principal','institution','11111111-1111-1111-1111-111111111111'),
 ('33333333-3333-3333-3333-333333333333','teacher','institution','11111111-1111-1111-1111-111111111111'),
 ('44444444-4444-4444-4444-444444444444','teacher','institution','11111111-1111-1111-1111-111111111111'),
 ('55555555-5555-5555-5555-555555555555','student','institution','11111111-1111-1111-1111-111111111111'),
 ('66666666-6666-6666-6666-666666666666','parent','institution','11111111-1111-1111-1111-111111111111'),
 ('77777777-7777-7777-7777-777777777777','coordinator','institution','11111111-1111-1111-1111-111111111111');

insert into public.parent_student_links (parent_person_id, student_person_id, relationship, verification_status, verified_by, verified_at, is_primary)
values ('66666666-6666-6666-6666-666666666666','55555555-5555-5555-5555-555555555555','father','verified','11111111-1111-1111-1111-111111111111', now(), true);

insert into public.documents (id, title, category, visibility, status, external_url, uploaded_by) values
 ('aaaaaaaa-0000-0000-0000-000000000001','Published for students','notes','students','published','https://example.test/a.pdf', null),
 ('aaaaaaaa-0000-0000-0000-000000000002','Published public','syllabus','public','published','https://example.test/b.pdf', null),
 ('aaaaaaaa-0000-0000-0000-000000000003','Published staff only','policy','staff','published','https://example.test/c.pdf', null),
 ('aaaaaaaa-0000-0000-0000-000000000004','Draft for students','notes','students','draft','https://example.test/d.pdf', null),
 ('aaaaaaaa-0000-0000-0000-000000000005','Archived for students','notes','students','archived','https://example.test/e.pdf', null),
 ('aaaaaaaa-0000-0000-0000-000000000006','Teacher own draft','notes','staff','draft','https://example.test/teacher.pdf','33333333-3333-3333-3333-333333333333');
SQL

PASS=0; FAIL=0
as_role() { # role, sub, sql
  local role="$1" sub="$2" sql="$3"
  "${PSQL[@]}" -At <<SQL 2>&1
begin;
select set_config('request.jwt.claim.sub', '$sub', true) \g /dev/null
set local role $role;
$sql;
rollback;
SQL
}
as_role_commit() { # role, sub, sql - commits, for audit workflow checks
  local role="$1" sub="$2" sql="$3"
  "${PSQL[@]}" -At <<SQL 2>&1
begin;
select set_config('request.jwt.claim.sub', '$sub', true) \g /dev/null
set local role $role;
$sql;
commit;
SQL
}
check_eq() { # label expected actual
  if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "PASS  $1 => response: $3"; else FAIL=$((FAIL+1)); echo "FAIL  $1 (expected [$2], got [$3])"; fi
}
expect_err() { # label pattern sql-output
  local line
  line=$(grep -i -m1 "$2" <<<"$3" | tr -d '\n' | cut -c1-160)
  if [ -n "$line" ]; then PASS=$((PASS+1)); echo "PASS  $1 => response: $line"; else FAIL=$((FAIL+1)); echo "FAIL  $1 (no match for [$2] in [$3])"; fi
}

ADMIN=11111111-1111-1111-1111-111111111111
PRINCIPAL=22222222-2222-2222-2222-222222222222
COORDINATOR=77777777-7777-7777-7777-777777777777
TEACHER1=33333333-3333-3333-3333-333333333333
TEACHER2=44444444-4444-4444-4444-444444444444
STUDENT=55555555-5555-5555-5555-555555555555
PARENT=66666666-6666-6666-6666-666666666666

echo "== Negative and role-scope RLS checks =="
out=$(as_role anon '' "select count(*) from public.documents;")
expect_err "1a anon SELECT documents refused" "permission denied" "$out"
out=$(as_role anon '' "insert into public.documents (title,category,visibility,status,external_url) values ('Anon try','notes','public','published','https://example.test/x.pdf');")
expect_err "1b anon INSERT documents refused" "permission denied" "$out"
out=$(as_role anon '' "select private.current_person_id();")
expect_err "1c anon cannot execute private helper" "permission denied" "$out"
out=$(as_role anon '' "update public.documents set title='Anon edit' where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "1d anon UPDATE documents refused" "permission denied" "$out"
out=$(as_role anon '' "delete from public.documents where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "1e anon DELETE documents refused" "permission denied" "$out"

out=$(as_role authenticated "$STUDENT" "select string_agg(title, '|' order by title) from public.documents;")
check_eq "2 student sees only published students/public rows" "Published for students|Published public" "$out"
out=$(as_role authenticated "$PARENT" "select string_agg(title, '|' order by title) from public.documents;")
check_eq "3 parent sees only published students/public rows" "Published for students|Published public" "$out"

out=$(as_role authenticated "$TEACHER1" "select count(*) from public.documents;")
check_eq "4 staff (teacher) sees all resource rows" "6" "$out"
out=$(as_role authenticated "$PRINCIPAL" "select count(*) from public.documents;")
check_eq "4b principal sees all resource rows" "6" "$out"
out=$(as_role authenticated "$COORDINATOR" "select count(*) from public.documents;")
check_eq "4c coordinator sees all resource rows" "6" "$out"

out=$(as_role authenticated "$TEACHER1" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Teacher draft', 'notes','students','draft','https://example.test/t.pdf','$TEACHER1') returning status;")
check_eq "5a teacher can insert a draft" "draft" "$out"
out=$(as_role authenticated "$TEACHER1" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Teacher publish', 'notes','students','published','https://example.test/t2.pdf','$TEACHER1');")
expect_err "5b teacher cannot insert a published row" "row-level security" "$out"
out=$(as_role authenticated "$TEACHER1" "with u as (update public.documents set title='Teacher Edited' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "5c teacher cannot update a published row (0 rows)" "0" "$out"
out=$(as_role authenticated "$TEACHER1" "with u as (update public.documents set title='Teacher Edited Draft' where id='aaaaaaaa-0000-0000-0000-000000000006' returning 1) select count(*) from u;")
check_eq "5d teacher can update their own draft" "1" "$out"
out=$(as_role authenticated "$TEACHER1" "update public.documents set status='published' where id='aaaaaaaa-0000-0000-0000-000000000006';")
expect_err "5e teacher cannot publish their draft by update" "row-level security" "$out"
out=$(as_role authenticated "$TEACHER2" "with u as (update public.documents set title='Other Teacher Edit' where id='aaaaaaaa-0000-0000-0000-000000000006' returning 1) select count(*) from u;")
check_eq "5f another teacher can update the staff-wide draft" "1" "$out"

out=$(as_role authenticated "$COORDINATOR" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Coordinator draft', 'notes','students','draft','https://example.test/c1.pdf','$COORDINATOR') returning status;")
check_eq "5g coordinator can insert a draft" "draft" "$out"
out=$(as_role authenticated "$COORDINATOR" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Coordinator publish', 'notes','students','published','https://example.test/c2.pdf','$COORDINATOR');")
expect_err "5h coordinator cannot insert a published row" "row-level security" "$out"
out=$(as_role authenticated "$COORDINATOR" "with u as (update public.documents set title='Coordinator Edited' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "5i coordinator cannot update a published row (0 rows)" "0" "$out"
out=$(as_role authenticated "$COORDINATOR" "update public.documents set status='published' where id='aaaaaaaa-0000-0000-0000-000000000006';")
expect_err "5j coordinator cannot publish a draft by update" "row-level security" "$out"
out=$(as_role authenticated "$COORDINATOR" "with u as (update public.documents set title='Coordinator Edited Draft' where id='aaaaaaaa-0000-0000-0000-000000000006' returning 1) select count(*) from u;")
check_eq "5k coordinator can update a draft" "1" "$out"

out=$(as_role authenticated "$ADMIN" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Admin publishes', 'form','students','published','https://example.test/p.pdf','$ADMIN') returning status || '|' || (published_at is not null)::text;")
check_eq "6a admin can insert and publish (published_at auto-set)" "published|true" "$out"
out=$(as_role authenticated "$ADMIN" "with u as (update public.documents set title='Admin Edit' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "6b admin can update any document" "1" "$out"

out=$(as_role authenticated "$PRINCIPAL" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Principal publishes', 'form','students','published','https://example.test/pr.pdf','$PRINCIPAL') returning status || '|' || (published_at is not null)::text;")
check_eq "6g principal can insert and publish (published_at auto-set)" "published|true" "$out"
out=$(as_role authenticated "$PRINCIPAL" "with u as (update public.documents set status='published' where id='aaaaaaaa-0000-0000-0000-000000000004' returning 1) select count(*) from u;")
check_eq "6h principal can publish a draft by update" "1" "$out"
out=$(as_role authenticated "$PRINCIPAL" "with u as (update public.documents set title='Principal Edit' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "6i principal can update a published document" "1" "$out"
out=$(as_role authenticated "$PRINCIPAL" "delete from public.documents where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "6j principal DELETE is refused (no grant)" "permission denied" "$out"
out=$(as_role authenticated "$ADMIN" "delete from public.documents where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "6c DELETE is refused (no grant)" "permission denied" "$out"
out=$(as_role authenticated "$ADMIN" "update public.documents set uploaded_by='$TEACHER1' where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "6d uploaded_by cannot be changed" "uploaded_by cannot be changed" "$out"
out=$(as_role authenticated "$ADMIN" "insert into public.documents (title,category,visibility,status,external_url) values ('Bad link','notes','students','draft','http://example.test/x.pdf');")
expect_err "6e non-HTTPS external_url refused by CHECK" "documents_external_url_check" "$out"
out=$(as_role authenticated "$ADMIN" "insert into public.documents (title,category,visibility,status) values ('No location','notes','students','draft');")
expect_err "6f document without storage_path or external_url refused" "documents_location_required_check" "$out"

out=$(as_role authenticated "$ADMIN" "insert into public.documents (title,category,visibility,status,external_url) values ('Audit target','notes','students','draft','https://example.test/audit.pdf'); select count(*) from public.audit_log where entity_type='documents';")
audit_count=$(tail -1 <<<"$out")
if [ "${audit_count:-0}" -ge 1 ] 2>/dev/null; then PASS=$((PASS+1)); echo "PASS  7 admin document insert writes an audit_log row"; else FAIL=$((FAIL+1)); echo "FAIL  7 audit_log row (got [$out])"; fi
out=$(as_role authenticated "$STUDENT" "select count(*) from public.audit_log;")
check_eq "7b student sees no audit rows" "0" "$out"

out=$(as_role authenticated "$STUDENT" "with u as (update public.documents set title='Student Edit' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "8a student cannot update a published row (0 rows)" "0" "$out"
out=$(as_role authenticated "$PARENT" "with u as (update public.documents set title='Parent Edit' where id='aaaaaaaa-0000-0000-0000-000000000001' returning 1) select count(*) from u;")
check_eq "8b parent cannot update a published row (0 rows)" "0" "$out"
out=$(as_role authenticated "$STUDENT" "insert into public.documents (title,category,visibility,status,external_url) values ('Student upload','notes','students','draft','https://example.test/s.pdf');")
expect_err "8c student cannot insert a document" "row-level security" "$out"
out=$(as_role authenticated "$PARENT" "insert into public.documents (title,category,visibility,status,external_url) values ('Parent upload','notes','students','draft','https://example.test/pa.pdf');")
expect_err "8d parent cannot insert a document" "row-level security" "$out"
out=$(as_role authenticated "$STUDENT" "delete from public.documents where id='aaaaaaaa-0000-0000-0000-000000000001';")
expect_err "8e student DELETE is refused (no grant)" "permission denied" "$out"

echo "== Object checks =="
out=$("${PSQL[@]}" -At -c "select relrowsecurity || '|' || relforcerowsecurity from pg_class where oid='public.documents'::regclass;")
check_eq "8 RLS enabled, force-RLS off" "true|false" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from information_schema.role_table_grants where table_name='documents' and grantee='anon';")
check_eq "9 no anon grants on documents" "0" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_policies where schemaname='public' and tablename='documents';")
check_eq "10 three RLS policies on documents" "3" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_trigger where tgrelid='public.documents'::regclass and not tgisinternal;")
check_eq "11 three triggers on documents (updated_at, before_write, audit)" "3" "$out"

echo "== Idempotent re-apply on throwaway DB =="
if "${PSQL[@]}" -f "$REPO/cms/supabase/migrations/20261220000000_documents.sql" >/tmp/reapply.log 2>&1; then PASS=$((PASS+1)); echo "PASS  12 documents migration re-applies cleanly"; else FAIL=$((FAIL+1)); echo "FAIL  12 re-apply"; tail -5 /tmp/reapply.log; fi
out=$("${PSQL[@]}" -At -c "select count(*) from public.documents;")
check_eq "13 rows preserved after re-apply" "6" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_policies where schemaname='public' and tablename='documents';")
check_eq "14 policy count unchanged after re-apply" "3" "$out"

echo "== Audit trail for create, publish, archive, re-publish and unauthorized attempts =="
DOC_ID=$(as_role_commit authenticated "$TEACHER1" "insert into public.documents (title,category,visibility,status,external_url,uploaded_by) values ('Audit workflow doc','notes','students','draft','https://example.test/audit-workflow.pdf','$TEACHER1') returning id;" | tail -1 | tr -d '[:space:]')
if [[ "$DOC_ID" =~ ^[0-9a-f-]{36}$ ]]; then PASS=$((PASS+1)); echo "PASS  7c1 teacher creates a workflow document => response: id $DOC_ID"; else FAIL=$((FAIL+1)); echo "FAIL  7c1 teacher create workflow doc (got [$DOC_ID])"; DOC_ID="aaaaaaaa-0000-0000-0000-000000000006"; fi
out=$("${PSQL[@]}" -At -c "select action||'|'||coalesce(actor_person_id::text,'null')||'|'||entity_type||'|'||entity_id||'|'||coalesce(after->>'status','')||'|'||(created_at is not null)::text from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='insert' order by created_at desc limit 1;")
check_eq "7c2 create writes insert audit entry with actor, doc id, status and timestamp" "insert|$TEACHER1|documents|$DOC_ID|draft|true" "$out"

out=$(as_role_commit authenticated "$PRINCIPAL" "update public.documents set status='published' where id='$DOC_ID' and status='draft' returning status;")
check_eq "7d principal publishes the draft" "published" "$out"
PUB_AT=$("${PSQL[@]}" -At -c "select after->>'published_at' from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='update' order by created_at desc limit 1;")
out=$("${PSQL[@]}" -At -c "select action||'|'||coalesce(actor_person_id::text,'null')||'|'||coalesce(before->>'status','null')||'|'||coalesce(after->>'status','null')||'|'||(after->>'published_at' is not null)::text||'|'||(created_at is not null)::text from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='update' order by created_at desc limit 1;")
check_eq "7e publish writes audit entry (operation, actor, doc, draft->published, timestamp)" "update|$PRINCIPAL|draft|published|true|true" "$out"

out=$(as_role_commit authenticated "$PRINCIPAL" "update public.documents set status='archived' where id='$DOC_ID' and status='published' returning status;")
check_eq "7f principal archives the published document" "archived" "$out"
out=$("${PSQL[@]}" -At -c "select action||'|'||coalesce(actor_person_id::text,'null')||'|'||coalesce(before->>'status','null')||'|'||coalesce(after->>'status','null')||'|'||(created_at is not null)::text from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='update' order by created_at desc limit 1;")
check_eq "7g archive writes audit entry (operation, actor, doc, published->archived, timestamp)" "update|$PRINCIPAL|published|archived|true" "$out"

out=$(as_role_commit authenticated "$PRINCIPAL" "update public.documents set status='published' where id='$DOC_ID' and status='archived' returning status;")
check_eq "7h principal re-publishes the archived document" "published" "$out"
REPUB_AT=$("${PSQL[@]}" -At -c "select after->>'published_at' from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='update' order by created_at desc limit 1;")
out=$("${PSQL[@]}" -At -c "select action||'|'||coalesce(actor_person_id::text,'null')||'|'||coalesce(before->>'status','null')||'|'||coalesce(after->>'status','null')||'|'||(created_at is not null)::text from public.audit_log where entity_type='documents' and entity_id='$DOC_ID' and action='update' order by created_at desc limit 1;")
check_eq "7i re-publish writes audit entry (operation, actor, doc, archived->published, timestamp)" "update|$PRINCIPAL|archived|published|true" "$out"
check_eq "7j re-publish keeps the original published_at" "$PUB_AT" "$REPUB_AT"

before_count=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log where entity_type='documents' and entity_id='$DOC_ID';")
out=$(as_role_commit authenticated "$STUDENT" "with u as (update public.documents set title='Unauth Student Edit' where id='$DOC_ID' returning 1) select count(*) from u;")
check_eq "7k unauthorized student update changes 0 rows" "0" "$out"
out=$(as_role_commit authenticated "$TEACHER1" "with u as (update public.documents set status='archived' where id='$DOC_ID' returning 1) select count(*) from u;")
check_eq "7l unauthorized teacher archive changes 0 rows" "0" "$out"
out=$(as_role_commit authenticated "$COORDINATOR" "with u as (update public.documents set status='archived' where id='$DOC_ID' returning 1) select count(*) from u;")
check_eq "7m unauthorized coordinator archive changes 0 rows" "0" "$out"
after_count=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log where entity_type='documents' and entity_id='$DOC_ID';")
check_eq "7n unauthorized attempts add no audit rows" "$before_count" "$after_count"
out=$("${PSQL[@]}" -At -c "select title||'|'||status from public.documents where id='$DOC_ID';")
check_eq "7o unauthorized attempts leave the row unchanged" "Audit workflow doc|published" "$out"

echo "== Audit fix migration idempotency and shared-table behaviour =="
AUDIT_ROWS_BEFORE_FIX_REAPPLY=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log;")
if "${PSQL[@]}" -f "$REPO/cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql" >/tmp/audit_reapply.log 2>&1; then PASS=$((PASS+1)); echo "PASS  13a audit fix migration re-applies cleanly"; else FAIL=$((FAIL+1)); echo "FAIL  13a audit fix re-apply"; tail -5 /tmp/audit_reapply.log; fi
out=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log;")
check_eq "13b audit fix re-apply adds no audit rows" "$AUDIT_ROWS_BEFORE_FIX_REAPPLY" "$out"
out=$(as_role_commit authenticated "$ADMIN" "update public.parent_student_links set relationship='guardian' where parent_person_id='$PARENT' and student_person_id='$STUDENT' returning relationship;")
check_eq "13c admin updates another audited table (parent_student_links)" "guardian" "$out"
out=$("${PSQL[@]}" -At -c "select coalesce(before->>'relationship','null')||'|'||coalesce(after->>'relationship','null')||'|'||coalesce(actor_person_id::text,'null') from public.audit_log where entity_type='parent_student_links' and action='update' order by created_at desc limit 1;")
check_eq "13d shared fix records old and new rows on parent_student_links" "father|guardian|$ADMIN" "$out"
AUDIT_BEFORE_ROLLBACK=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log where entity_type='documents';")
echo "== Rollback on throwaway DB =="
if "${PSQL[@]}" -f "$REPO/cms/supabase/tests/documents_rollback.sql" >/tmp/rollback.log 2>&1; then PASS=$((PASS+1)); echo "PASS  15 rollback script runs cleanly"; else FAIL=$((FAIL+1)); echo "FAIL  15 rollback"; tail -5 /tmp/rollback.log; fi
out=$("${PSQL[@]}" -At -c "select coalesce(to_regclass('public.documents')::text,'none');")
check_eq "16 rollback drops public.documents" "none" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_proc where proname='fn_documents_before_write';")
check_eq "17 rollback drops private.fn_documents_before_write" "0" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_policies where schemaname='public' and tablename='documents';")
check_eq "18 rollback removes documents policies" "0" "$out"
out=$("${PSQL[@]}" -At -c "select case when to_regclass('public.people') is not null then 'present' else 'missing' end;")
check_eq "19 earlier CMS table public.people remains after rollback" "present" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log where entity_type='documents';")
check_eq "20 existing documents audit rows preserved after rollback" "$AUDIT_BEFORE_ROLLBACK" "$out"
out=$("${PSQL[@]}" -At -c "select count(*) from public.audit_log where entity_type='documents' and entity_id='$DOC_ID';")
check_eq "20b workflow audit entries (create, publish, archive, re-publish) remain after rollback" "4" "$out"
if "${PSQL[@]}" -f "$REPO/cms/supabase/migrations/20261220000000_documents.sql" >/tmp/reapply2.log 2>&1; then PASS=$((PASS+1)); echo "PASS  21 migration re-applies cleanly after rollback"; else FAIL=$((FAIL+1)); echo "FAIL  21 re-apply after rollback"; tail -5 /tmp/reapply2.log; fi
out=$("${PSQL[@]}" -At -c "select count(*) from pg_policies where schemaname='public' and tablename='documents';")
check_eq "22 policies restored after re-apply" "3" "$out"

echo ""
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
