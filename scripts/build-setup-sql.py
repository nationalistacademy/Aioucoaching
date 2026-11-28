#!/usr/bin/env python3
"""Build supabase/setup.sql: every migration in filename order, as one paste for the Supabase SQL editor.

    python3 scripts/build-setup-sql.py            # write the file
    python3 scripts/build-setup-sql.py --check    # fail if it is stale

The generated file is a concatenation, so it must never be edited by hand: change a migration, then
regenerate. Only the header, the role block and the confirmation query live here.
"""

from __future__ import annotations

import argparse
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MIGRATIONS = ROOT / "supabase" / "migrations"
OUTPUT = ROOT / "supabase" / "setup.sql"

ROLE_BLOCK = """\
-- ---------------------------------------------------------------------------
-- 4/5  Staff role claim — SET THE EMAIL BELOW
--
-- RLS reads the role from the JWT (app_metadata.role), so a signed-in user without this claim can
-- read almost nothing. Allowed roles: admin, principal, coordinator, teacher, accounts, student,
-- guardian. While target_email is null this block does nothing except raise a notice, so the file is
-- safe to paste before the account exists.
-- ---------------------------------------------------------------------------

do $$
declare
  target_email text := null;    -- <-- your staff account's email, e.g. 'you@college.pk'
  target_role  text := 'admin'; -- <-- admin | principal | coordinator | teacher | accounts | student | guardian
  affected     int;
begin
  if target_email is null then
    raise notice 'Skipped the role claim: set target_email in section 4 and re-run it (the file is safe to re-run).';
    return;
  end if;

  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
                             || jsonb_build_object('role', target_role)
   where lower(email) = lower(target_email);

  get diagnostics affected = row_count;

  if affected = 0 then
    raise notice 'No auth user for %. Create it under Authentication → Users, then re-run section 4.', target_email;
  else
    raise notice 'Set app_metadata.role = % on % account(s). Sign out and back in so the JWT is reissued.', target_role, affected;
  end if;
end $$;
"""

DASHBOARD_BLOCK = """\
-- ---------------------------------------------------------------------------
-- What this file cannot do (dashboard, one setting each)
--
-- 1. Expose the schema, so PostgREST serves /rest/v1/programmes with Accept-Profile: college.
--    Settings → API → Exposed schemas → add `college`. The SQL equivalent is:
--        alter role authenticator set pgrst.db_schemas = 'public, storage, graphql_public, college';
--        notify pgrst, 'reload config';
--    (The dashboard toggle is preferred; the statement only works if the role is owned by you.)
-- 2. Create the staff user itself: Authentication → Users → Add user, then section 4 above.
-- ---------------------------------------------------------------------------
"""

CONFIRM_BLOCK = """\
-- ---------------------------------------------------------------------------
-- 5/5  Confirmation — read-only, safe to run on its own
-- ---------------------------------------------------------------------------

select 'college tables'                    as what, count(*)::text as value from information_schema.tables where table_schema = 'college'
union all
select 'college policies',                        count(*)::text                from pg_policies where schemaname = 'college'
union all
select 'public policies',                         count(*)::text                from pg_policies where schemaname = 'public'
union all
select 'accounts with an app_metadata role',      count(*)::text                from auth.users where raw_app_meta_data ? 'role'
order by 1;
"""

HEADER = """\
-- ===========================================================================
-- AIOU Coaching — one-paste Supabase setup
-- ===========================================================================
--
-- Everything the SaaS app needs in the database, in a single file, in migration order:
--
--   1. {m1}
--   2. {m2}
--   3. {m3}
--   4. app_metadata.role for one staff account (edit the email first)
--   5. a read-only confirmation query
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Then add `college` under Settings → API → Exposed schemas, and sign in to the app's Settings →
-- Connection self-test to see each table pass.
--
-- Safe to re-run. Every statement is additive (create … if not exists, drop policy if exists);
-- section 2 carries its own transaction, so a failure there rolls back only that section. Objects
-- created by earlier sections stay, and re-running finishes the rest.
--
-- GENERATED FILE — do not edit by hand. Change a migration, then:
--     python3 scripts/build-setup-sql.py
--     python3 scripts/build-setup-sql.py --check     # fails when this file is stale
-- ===========================================================================


"""


def build() -> str:
    files = sorted(MIGRATIONS.glob("*.sql"))
    if not files:
        raise SystemExit("no migrations found under supabase/migrations/")
    if len(files) != 3:
        raise SystemExit(
            f"expected 3 migrations, found {len(files)}: the header and section numbers in this "
            "generator assume three. Update ROLE/CONFIRM numbering before adding a migration."
        )

    names = [f.name for f in files]
    parts = [HEADER.format(m1=names[0], m2=names[1], m3=names[2])]

    for index, path in enumerate(files, start=1):
        body = path.read_text(encoding="utf-8").rstrip("\n")
        parts.append(
            f"-- ===========================================================================\n"
            f"-- {index}/5  supabase/migrations/{path.name}\n"
            f"-- ===========================================================================\n"
            f"{body}\n\n"
        )

    parts.append(ROLE_BLOCK + "\n")
    parts.append(DASHBOARD_BLOCK + "\n")
    parts.append(CONFIRM_BLOCK)
    return "".join(parts)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if supabase/setup.sql is out of date")
    args = parser.parse_args()

    content = build()
    if args.check:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != content:
            print(f"STALE: {OUTPUT.relative_to(ROOT)} differs from the migrations. Run "
                  "python3 scripts/build-setup-sql.py", file=sys.stderr)
            return 1
        print(f"setup.sql is up to date ({content.count(chr(10))} lines)")
        return 0

    OUTPUT.write_text(content, encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)} ({content.count(chr(10))} lines)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
