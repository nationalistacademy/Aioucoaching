#!/usr/bin/env bash
# Supplementary throwaway-DB review for PR #98's shared audit fix.
# Applies all CMS migrations and checks every audit trigger, INSERT/UPDATE/DELETE
# snapshots, secret-key stripping and actor attribution. Never touches live.
# Usage: bash cms/supabase/tests/audit_function_review.sh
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
DATA=$(mktemp -d /tmp/pgaudit-data.XXXXXX)
SOCK=$(mktemp -d /tmp/pgaudit-sock.XXXXXX)
PORT=${PGPORT_AUDIT_TEST:-55433}
"$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 >/tmp/pgaudit-initdb.log 2>&1 || { echo "INITDB FAILED"; tail -5 /tmp/pgaudit-initdb.log; exit 1; }
"$PGBIN/pg_ctl" -D "$DATA" -o "-k $SOCK -p $PORT -c listen_addresses=''" -l /tmp/pgaudit.log start >/dev/null || { echo "START FAILED"; tail -10 /tmp/pgaudit.log; exit 1; }
cleanup() { "$PGBIN/pg_ctl" -D "$DATA" stop -m immediate >/dev/null 2>&1; rm -rf "$DATA" "$SOCK"; }
trap cleanup EXIT
PSQL=("$PGBIN/psql" -h "$SOCK" -p "$PORT" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)

"${PSQL[@]}" >/dev/null <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
SQL

for f in "$REPO"/cms/supabase/migrations/*.sql; do
  "${PSQL[@]}" -f "$f" >/tmp/pgaudit-apply.log 2>&1 || { echo "APPLY FAILED: $f"; tail -10 /tmp/pgaudit-apply.log; exit 1; }
done

"${PSQL[@]}" >/dev/null <<'SQL'
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.people (id, person_type, full_name, email, status)
values ('11111111-1111-1111-1111-111111111111','staff','Admin User','admin@example.test','active');
insert into public.profiles (id, email, person_id, status)
values ('11111111-1111-1111-1111-111111111111','admin@example.test','11111111-1111-1111-1111-111111111111','active');
SQL

PASS=0; FAIL=0
check_eq() { if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "PASS  $1 => response: $3"; else FAIL=$((FAIL+1)); echo "FAIL  $1 (expected [$2], got [$3])"; fi; }
ADMIN=11111111-1111-1111-1111-111111111111

echo "== Migrations and audit triggers =="
out=$("${PSQL[@]}" -At -c "select string_agg(tgrelid::regclass::text, ', ' order by tgrelid::regclass::text) from pg_trigger where tgfoid='private.fn_audit_row()'::regprocedure and not tgisinternal;")
check_eq "A1 14 audit triggers use private.fn_audit_row()" "14" "$(tr ',' '\n' <<<"$out" | sed '/^$/d' | wc -l | tr -d ' ')"
echo "      tables: $out"
out=$("${PSQL[@]}" -At -c "select count(*) from pg_trigger where tgfoid='private.fn_audit_row()'::regprocedure and not tgisinternal and tgtype = 29;")
check_eq "A2 all 14 audit triggers are AFTER INSERT/UPDATE/DELETE row triggers" "14" "$out"
out=$("${PSQL[@]}" -At -c "select prosecdef || '|' || (proconfig::text like '%search_path=%') from pg_proc where oid='private.fn_audit_row()'::regprocedure;")
check_eq "A3 function is security definer with fixed search_path" "true|true" "$out"
out=$("${PSQL[@]}" -At -c "select has_function_privilege('anon','private.fn_audit_row()','execute') || '|' || has_function_privilege('authenticated','private.fn_audit_row()','execute');")
check_eq "A4 anon and authenticated cannot execute fn_audit_row directly" "false|false" "$out"

echo "== INSERT, UPDATE, DELETE, secret stripping and actor on an audited table =="
out=$("${PSQL[@]}" -At <<SQL 2>&1
begin;
select set_config('request.jwt.claim.sub', '$ADMIN', true) \g /dev/null
create temp table audit_probe (
  id uuid primary key default gen_random_uuid(),
  label text,
  secret text,
  token text,
  qr_token text,
  password_hash text,
  cnic text
);
create trigger audit_probe_audit after insert or update or delete on audit_probe
  for each row execute function private.fn_audit_row();
insert into audit_probe (id, label, secret, token, qr_token, password_hash, cnic)
values ('99999999-9999-9999-9999-999999999999', 'v1', 's1', 't1', 'q1', 'h1', 'c1');
update audit_probe set label='v2', secret='s2', token='t2' where id='99999999-9999-9999-9999-999999999999';
delete from audit_probe where id='99999999-9999-9999-9999-999999999999';
select action
  ||'|'||coalesce(actor_person_id::text,'null')
  ||'|'||coalesce(before->>'label','null')
  ||'|'||coalesce(after->>'label','null')
  ||'|'||(before is null)::text
  ||'|'||(after is null)::text
  ||'|'||((coalesce(before,'{}'::jsonb) || coalesce(after,'{}'::jsonb)) ?| array['secret','token','qr_token','password_hash','cnic'])::text
from public.audit_log where entity_type='audit_probe' order by created_at, action desc;
rollback;
SQL
)
lines=$(grep -E '^(insert|update|delete)\|' <<<"$out")
out_insert=$(grep '^insert|' <<<"$lines")
out_update=$(grep '^update|' <<<"$lines")
out_delete=$(grep '^delete|' <<<"$lines")
check_eq "A5 INSERT: before null, after new row, actor admin, secrets stripped" "insert|$ADMIN|null|v1|true|false|false" "$out_insert"
check_eq "A6 UPDATE: before old row, after new row, actor admin, secrets stripped" "update|$ADMIN|v1|v2|false|false|false" "$out_update"
check_eq "A7 DELETE: before old row, after null, actor admin, secrets stripped" "delete|$ADMIN|v2|null|false|true|false" "$out_delete"

echo "== Unauthorized audit_log writes still refused =="
out=$("${PSQL[@]}" -At <<SQL 2>&1
begin;
select set_config('request.jwt.claim.sub', '$ADMIN', true) \g /dev/null
set local role authenticated;
delete from public.audit_log where entity_type='audit_probe';
rollback;
SQL
)
if grep -qi "permission denied" <<<"$out"; then PASS=$((PASS+1)); echo "PASS  A8 authenticated DELETE on audit_log refused => response: permission denied"; else FAIL=$((FAIL+1)); echo "FAIL  A8 audit_log delete refusal (got [$out])"; fi

echo ""
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
