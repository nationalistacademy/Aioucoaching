/*
 * Regression test for the live project shape: supabase/setup.sql must apply to a project that has
 * the identity/academic tables but not the legacy LMS ones (enrollments, quiz_attempts,
 * quiz_answers, private.quiz_question_keys).
 *
 * The LMS hardening migration used to fail there with
 *   42P01 relation "public.enrollments" does not exist
 * which aborted the whole paste on Supabase. This runs the shipped setup.sql, not the migrations,
 * because that is what a user pastes.
 *
 *   cd tests/schema && node live-shape.test.mjs
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const SETUP = readFileSync(join(ROOT, 'supabase', 'setup.sql'), 'utf8');
const BASELINE = readFileSync(join(here, 'live-shape-baseline.sql'), 'utf8');

const SHIM = `
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_app_meta_data jsonb default '{}'::jsonb
);
create or replace function auth.uid() returns uuid language sql stable as $shim$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$shim$;
create or replace function auth.jwt() returns jsonb language sql stable as $shim$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb);
$shim$;
grant usage on schema auth to anon, authenticated;
grant select on auth.users to authenticated;
`;

let pass = 0;
const failures = [];
const ok = (name) => { pass += 1; console.log('  ok    ' + name); };
const fail = (name, detail) => { failures.push(`${name} :: ${detail}`); console.log('  FAIL  ' + name + ' :: ' + detail); };

const db = await PGlite.create();

const one = async (sql, params) => (await db.query(sql, params)).rows[0];

console.log('\n== live-shaped project: no LMS tables ==');
try {
  await db.exec(SHIM);
  await db.exec(BASELINE);
  ok('shim + live-shape baseline applied (no enrollments/quiz tables)');
} catch (e) {
  console.log('  FATAL baseline: ' + e.message);
  process.exit(1);
}

console.log('\n== the shipped setup.sql ==');
try {
  await db.exec(SETUP);
  ok('setup.sql applies in one paste');
} catch (e) {
  fail('setup.sql applies in one paste', String(e.message).split('\n')[0]);
}

let tables = 0;
let policies = 0;
try {
  tables = (await one(`select count(*)::int as n from information_schema.tables where table_schema = 'college'`)).n;
  policies = (await one(`select count(*)::int as n from pg_policies where schemaname = 'college'`)).n;
} catch (e) {
  fail('college schema readable', e.message);
}
if (tables === 28) ok('college has 28 tables'); else fail('college tables', `expected 28, got ${tables}`);
if (policies === 41) ok('college has 41 policies'); else fail('college policies', `expected 41, got ${policies}`);

// The LMS bits must be skipped structurally, not half-applied: no helper left pointing at a table
// that does not exist, and no policy hanging off a missing relation.
if ((await one(`select to_regprocedure('public.is_enrolled(uuid)') as p`)).p === null)
  ok('is_enrolled() is not created while public.enrollments is absent');
else fail('is_enrolled()', 'created without its table');
if ((await one(`select to_regprocedure('public.submit_quiz_attempt(uuid, jsonb)') as p`)).p === null)
  ok('the quiz RPC wrapper is not created while private.submit_quiz_attempt is absent');
else fail('quiz RPC wrapper', 'created without its private routine');
const lmsLeft = (await one(`select count(*)::int as n from pg_policies
  where schemaname = 'public' and policyname = any($1)`,
  [['enrollments_admin_insert', 'enrollments_admin_update', 'questions_read_published']])).n;
if (lmsLeft === 1) ok('no enrollment/quiz policy is created on absent tables (only questions_read_published)');
else fail('LMS policies on absent tables', `expected 1 (question_bank only), got ${lmsLeft}`);

const publicPolicies = (await one(`select count(*)::int as n from pg_policies where schemaname = 'public'`)).n;
if (publicPolicies === 8) ok('public keeps its 8 owner/admin policies (LMS ones skipped)');
else fail('public policies', `expected 8, got ${publicPolicies}`);

const noRoleYet = (await one(`select count(*)::int as n from auth.users where raw_app_meta_data ? 'role'`)).n;
if (noRoleYet === 0) ok('role block is a no-op while target_email is null');
else fail('role block no-op', `${noRoleYet} account(s) changed`);

console.log('\n== re-running is safe ==');
try {
  await db.exec(SETUP);
  ok('a second paste of setup.sql applies cleanly');
} catch (e) {
  fail('second paste', String(e.message).split('\n')[0]);
}

console.log('\n== role claim with an email filled in ==');
await db.exec(`insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'staff@college.pk')`);
const filled = SETUP.replace('target_email text := null;', `target_email text := 'staff@college.pk';`);
try {
  await db.exec(filled);
  const role = (await one(`select raw_app_meta_data ->> 'role' as role from auth.users where email = 'staff@college.pk'`)).role;
  if (role === 'admin') ok('the staff account gets app_metadata.role = admin');
  else fail('role claim', `role is ${role}`);
  const still = (await one(`select count(*)::int as n from information_schema.tables where table_schema = 'college'`)).n;
  if (still === 28) ok('the college schema survives the re-run (28 tables)');
  else fail('schema after role claim', `${still} tables`);
} catch (e) {
  fail('role claim run', String(e.message).split('\n')[0]);
}

console.log('\n== result ==');
console.log('  passed: ' + pass);
console.log('  failed: ' + failures.length);
for (const f of failures) console.log('   - ' + f);
process.exit(failures.length ? 1 : 0);
