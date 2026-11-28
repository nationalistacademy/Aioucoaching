/*
 * Applies supabase/migrations/20261128120000_college_management_core.sql to a real PostgreSQL
 * (PGlite = PostgreSQL compiled to WASM) with a small Supabase shim, then checks the behaviour the
 * blueprint promises: constraints, the rule triggers, the audit trail and RLS.
 *
 *   cd tests/schema && npm install && node college-schema.test.mjs
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(here, '..', '..', 'supabase', 'migrations');

/* Migrations that were applied to the live project and cannot run on an empty database: they alter
   tables created outside this repository (profiles, quizzes, the private schema). They are listed
   here explicitly, with the reason, instead of being guessed at or silently skipped — a file that
   is not listed MUST apply, so a new migration can never go untested. */
const NEEDS_LIVE_SCHEMA = new Map([
  // Empty: live-baseline.sql now stands in for the tables the older migrations touch, so both of
  // them run. Keep the mechanism — a future file that genuinely cannot run on an empty database
  // must be listed here with its reason, and any file not listed must apply.
]);

const BASELINE = readFileSync(join(here, 'live-baseline.sql'), 'utf8');

const MIGRATION_FILES = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();

/* Minimal stand-in for the parts of Supabase the migration touches: auth.users, auth.uid(),
   auth.jwt() and the anon/authenticated roles. */
const SUPABASE_SHIM = `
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

const db = await PGlite.create();

let pass = 0;
const failures = [];

function ok(name) {
  pass += 1;
  console.log('  ok    ' + name);
}
function fail(name, detail) {
  failures.push(name + ' :: ' + detail);
  console.log('  FAIL  ' + name + ' :: ' + detail);
}
async function q(sql, params) {
  return db.query(sql, params);
}
async function one(sql, params) {
  const r = await q(sql, params);
  return r.rows[0];
}
async function expectError(name, sql, params) {
  try {
    await q(sql, params);
    fail(name, 'no error was raised');
  } catch (e) {
    ok(name + ' -> ' + String(e.message).split('\n')[0].slice(0, 80));
  }
}

/* ---------------------------------------------------------------- apply */
console.log('\n== applying every migration in order ==');
console.log(`  ${MIGRATION_FILES.length} migration file(s): ${MIGRATION_FILES.join(', ')}`);

try {
  await db.exec(SUPABASE_SHIM);
  ok('Supabase shim (auth schema, roles) is in place');
} catch (e) {
  console.log('  FATAL shim: ' + e.message);
  process.exit(1);
}

try {
  await db.exec(BASELINE);
  const baselineTables = (await one(`select count(*)::int as n from pg_tables where schemaname in ('public','private')`)).n;
  ok(`live schema stand-in applied (${baselineTables} public/private tables)`);
} catch (e) {
  console.log('  FATAL baseline: ' + e.message);
  process.exit(1);
}

// A stale exemption is a bug in this file: it would hide a migration that no longer exists.
let staleExemption = false;
for (const file of NEEDS_LIVE_SCHEMA.keys()) {
  if (!MIGRATION_FILES.includes(file)) {
    staleExemption = true;
    fail('stale exemption in NEEDS_LIVE_SCHEMA', file);
  }
}
if (!staleExemption) ok('every exemption still matches a file on disk');

// College migrations must always be exercised; exempting one would hide the schema under test.
for (const file of NEEDS_LIVE_SCHEMA.keys()) {
  if (MIGRATION_FILES.includes(file) &&
      readFileSync(join(MIGRATIONS_DIR, file), 'utf8').includes('college.')) {
    fail('a college migration is exempt from being applied', file);
  }
}

const applied = [];
let applyFailed = false;
for (const file of MIGRATION_FILES) {
  if (NEEDS_LIVE_SCHEMA.has(file)) continue;
  try {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
    applied.push(file);
  } catch (e) {
    applyFailed = true;
    fail(`migration ${file} applies on an empty database`, String(e.message).split('\n')[0]);
  }
}
if (!applyFailed) ok(`applied ${applied.length} migration(s) in order`);

const skipped = MIGRATION_FILES.filter((f) => NEEDS_LIVE_SCHEMA.has(f));
if (skipped.length) {
  console.log('  skipped (live schema required):');
  for (const file of skipped) console.log(`    - ${file}: ${NEEDS_LIVE_SCHEMA.get(file)}`);
}

// Re-running must be safe: every applied migration goes in a second time.
let idempotent = true;
for (const file of applied) {
  try {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
  } catch (e) {
    idempotent = false;
    fail(`re-applying ${file}`, String(e.message).split('\n')[0]);
  }
}
if (idempotent) ok(`${applied.length} migration(s) re-apply cleanly (idempotent)`);

const collegeMigration = '20261128120000_college_management_core.sql';
if (applied.includes(collegeMigration)) ok('the college schema migration is covered by this run');
else fail('college migration coverage', `${collegeMigration} was skipped or missing`);

/* ---------------------------------------------------------------- the LMS migrations did something */
// Applying is not the same as working: check the policies they create and the privileges they take
// away, so those two migrations are actually exercised rather than merely executed.
const lmsPolicyNames = ['enrollments_admin_insert', 'enrollments_admin_update', 'questions_read_published',
  'profiles_read_self_or_admin', 'profiles_update_self_or_admin', 'semesters_owner_all',
  'records_owner_all', 'plans_owner_all', 'attendance_owner_all', 'submissions_owner_all'];
const lmsPolicies = await one(`select count(*)::int as n from pg_policies
  where schemaname = 'public' and policyname = any($1)`, [lmsPolicyNames]);
if (lmsPolicies.n === lmsPolicyNames.length) ok(`LMS migrations created ${lmsPolicyNames.length} policies`);
else fail('LMS policy coverage', `${lmsPolicies.n} of ${lmsPolicyNames.length}`);

const priv = async (fn, args) => (await one(`select ${fn}(${args.map((a) => `'${a}'`).join(',')}) as ok`)).ok;
if (!(await priv('has_table_privilege', ['authenticated', 'public.quiz_attempts', 'insert'])))
  ok('authenticated can no longer insert quiz attempts directly');
else fail('quiz attempt insert revoked', 'authenticated still has insert');
if (!(await priv('has_table_privilege', ['authenticated', 'public.quiz_answers', 'insert'])))
  ok('authenticated can no longer insert quiz answers directly');
else fail('quiz answer insert revoked', 'authenticated still has insert');
if (!(await priv('has_table_privilege', ['authenticated', 'private.quiz_question_keys', 'select'])))
  ok('answer keys are unreadable by authenticated');
else fail('answer key revoke', 'authenticated can still read the keys');
if (!(await priv('has_column_privilege', ['authenticated', 'public.profiles', 'role', 'update'])))
  ok('authenticated cannot change its own role column');
else fail('profile role column', 'role is still updatable');
if (await priv('has_column_privilege', ['authenticated', 'public.profiles', 'theme', 'update']))
  ok('authenticated may still update the allowed profile columns');
else fail('profile theme column', 'theme lost its update grant');

const state = await one(`
  select (select count(*) from pg_tables where schemaname = 'college')::int as tables,
         (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid
            join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'college' and not t.tgisinternal)::int as triggers,
         (select count(*) from pg_policies where schemaname = 'college')::int as policies,
         (select count(*) from pg_tables where schemaname = 'college' and not rowsecurity)::int as no_rls`);
console.log(`  -> ${state.tables} tables, ${state.triggers} triggers, ${state.policies} policies`);
if (state.no_rls === 0) ok('RLS is enabled on every college table');
else fail('RLS on every table', `${state.no_rls} table(s) without RLS`);

const required = ['academic_sessions','programmes','class_sections','subjects','people','students','staff','guardians',
  'parent_student_links','class_enrollments','id_cards','attendance_devices','attendance_events','class_attendance',
  'fee_categories','fee_structures','invoices','invoice_items','payments','payment_allocations','payment_reversals',
  'expenses','exams','marks','academic_submissions','academic_approval_steps','academic_change_logs','audit_log'];
const actual = (await q(`select tablename from pg_tables where schemaname = 'college' order by 1`)).rows.map((r) => r.tablename);
const missingTables = required.filter((t) => !actual.includes(t));
const unlisted = actual.filter((t) => !required.includes(t));
if (!missingTables.length && !unlisted.length) ok(`all ${required.length} intended tables exist`);
else fail('table inventory', `missing: ${missingTables.join(',') || '-'} | extra: ${unlisted.join(',') || '-'}`);
const speculative = ['class_subjects', 'assignments', 'assignment_submissions'].filter((t) => actual.includes(t));
if (!speculative.length) ok('speculative tables are gone');
else fail('speculative tables', speculative.join(','));

/* ---------------------------------------------------------------- seed */
console.log('\n== seeding a small college ==');
const teacherUser = '11111111-1111-4111-8111-111111111111';
const principalUser = '22222222-2222-4222-8222-222222222222';
const studentUser = '33333333-3333-4333-8333-333333333333';
const guardianUser = '44444444-4444-4444-8444-444444444444';
const otherStudentUser = '55555555-5555-4555-8555-555555555555';

await q(`insert into auth.users (id, email) values
  ($1,'teacher@x.pk'), ($2,'principal@x.pk'), ($3,'student@x.pk'), ($4,'guardian@x.pk'), ($5,'other@x.pk')`,
  [teacherUser, principalUser, studentUser, guardianUser, otherStudentUser]);

const session = (await q(`insert into college.academic_sessions (name, starts_on, ends_on, is_current)
  values ('Spring 2027','2027-02-01','2027-07-31', true) returning id`)).rows[0].id;
const programme = (await q(`insert into college.programmes (code, title, level)
  values ('BS-CS','BS Computer Science','bs') returning id`)).rows[0].id;
const section = (await q(`insert into college.class_sections (programme_id, session_id, semester, section, capacity)
  values ($1,$2,3,'A',40) returning id`, [programme, session])).rows[0].id;
const subject = (await q(`insert into college.subjects (code, title, credit_hours, programme_id)
  values ('CS-301','Data Structures',3,$1) returning id`, [programme])).rows[0].id;

const personStudent = (await q(`insert into college.people (profile_id, person_type, full_name)
  values ($1,'student','Ali Student') returning id`, [studentUser])).rows[0].id;
const personOther = (await q(`insert into college.people (profile_id, person_type, full_name)
  values ($1,'student','Sara Other') returning id`, [otherStudentUser])).rows[0].id;
const personGuardian = (await q(`insert into college.people (profile_id, person_type, full_name)
  values ($1,'guardian','Abu Student') returning id`, [guardianUser])).rows[0].id;
const personTeacher = (await q(`insert into college.people (profile_id, person_type, full_name)
  values ($1,'staff','Sir Teacher') returning id`, [teacherUser])).rows[0].id;

const student = (await q(`insert into college.students (person_id, roll_no, programme_id, admission_session_id, current_section_id)
  values ($1,'R-1',$2,$3,$4) returning id`, [personStudent, programme, session, section])).rows[0].id;
const otherStudent = (await q(`insert into college.students (person_id, roll_no, programme_id, admission_session_id, current_section_id)
  values ($1,'R-2',$2,$3,$4) returning id`, [personOther, programme, session, section])).rows[0].id;
const guardian = (await q(`insert into college.guardians (person_id, occupation)
  values ($1,'Engineer') returning id`, [personGuardian])).rows[0].id;
await q(`insert into college.staff (person_id, employee_no, designation) values ($1,'E-1','Lecturer')`, [personTeacher]);
await q(`insert into college.class_enrollments (class_section_id, student_id, session_id) values ($1,$2,$3), ($1,$4,$3)`,
  [section, student, session, otherStudent]);
ok('sessions, programmes, sections, people and enrolments insert cleanly');

/* ---------------------------------------------------------------- constraints */
console.log('\n== constraints ==');
await expectError('second current session is rejected',
  `insert into college.academic_sessions (name, starts_on, ends_on, is_current)
   values ('Fall 2027','2027-08-01','2027-12-31', true)`);
await expectError('student without a person is rejected',
  `insert into college.students (person_id, roll_no) values ('00000000-0000-4000-8000-000000000000','R-9')`);
await expectError('invoice with a due date before issue date is rejected',
  `insert into college.invoices (invoice_no, student_id, session_id, issue_date, due_date, total_amount)
   values ('INV-BAD',$1,$2,'2027-03-10','2027-03-01',5000)`, [student, session]);

const invoice = (await q(`insert into college.invoices (invoice_no, student_id, session_id, due_date, total_amount)
  values ('INV-1',$1,$2,'2027-03-15',10000) returning id`, [student, session])).rows[0].id;
await q(`insert into college.invoice_items (invoice_id, description, amount) values ($1,'Tuition',10000)`, [invoice]);
await expectError('duplicate invoice number is rejected',
  `insert into college.invoices (invoice_no, student_id, session_id, due_date, total_amount)
   values ('INV-1',$1,$2,'2027-04-15',1000)`, [student, session]);

/* ---------------------------------------------------------------- money rules */
console.log('\n== money rules ==');
const payment = (await q(`insert into college.payments (receipt_no, student_id, amount, payment_method, received_by)
  values ('RCP-1',$1,12000,'cash',$2) returning id`, [student, principalUser])).rows[0].id;
await q(`insert into college.payment_allocations (payment_id, invoice_id, allocated_amount) values ($1,$2,6000)`,
  [payment, invoice]);
await expectError('allocation beyond the invoice total is rejected',
  `insert into college.payment_allocations (payment_id, invoice_id, allocated_amount) values ($1,$2,7000)`,
  [payment, invoice]);
await expectError('reversal larger than the payment is rejected',
  `insert into college.payment_reversals (payment_id, amount, reason) values ($1, 13000, 'typo')`, [payment]);

const reversal = await q(`insert into college.payment_reversals (payment_id, amount, reason, authorised_by)
  values ($1, 12000, 'wrong student', $2) returning id`, [payment, principalUser]);
const reversed = await one(`select status from college.payments where id = $1`, [payment]);
if (reversal.rows.length === 1 && reversed.status === 'reversed') ok('a valid reversal flips the payment to reversed');
else fail('reversal flow', JSON.stringify(reversed));
await expectError('the same payment cannot be reversed twice',
  `insert into college.payment_reversals (payment_id, amount, reason) values ($1, 100, 'again')`, [payment]);

/* ---------------------------------------------------------------- approval rules */
console.log('\n== approval rules ==');
const submission = (await q(`insert into college.academic_submissions (submission_kind, entity_type, entity_id, submitted_by, content_hash)
  values ('result','exam',$1,$2, encode(sha256('v1'::bytea),'hex')) returning id, content_hash`,
  [section, teacherUser])).rows[0];
await expectError('the submitter cannot approve their own submission',
  `insert into college.academic_approval_steps (submission_id, stage, decision, decision_by)
   values ($1,'teacher','approved',$2)`, [submission.id, teacherUser]);

const teacherStep = await q(`insert into college.academic_approval_steps (submission_id, stage, decision, decision_by, decision_at)
  values ($1,'teacher','approved',$2, now()) returning content_hash_at_decision`, [submission.id, principalUser]);
if (teacherStep.rows[0].content_hash_at_decision === submission.content_hash)
  ok('an approval step records the content hash it approved');
else fail('approval step hash', JSON.stringify(teacherStep.rows[0]));

await q(`update college.academic_submissions set status = 'in_review' where id = $1`, [submission.id]);
await expectError('publishing without principal approval is rejected',
  `update college.academic_submissions set status = 'published' where id = $1`, [submission.id]);

await q(`insert into college.academic_approval_steps (submission_id, stage, decision, decision_by, decision_at)
  values ($1,'principal','approved',$2, now())`, [submission.id, principalUser]);
const published = await one(`update college.academic_submissions set status = 'published' where id = $1
  returning status, published_at`, [submission.id]);
if (published.status === 'published' && published.published_at) ok('publish succeeds after principal approval');
else fail('publish after approval', JSON.stringify(published));

const superseded = await one(`update college.academic_submissions
  set content_hash = encode(sha256('v2'::bytea),'hex') where id = $1 returning status`, [submission.id]);
if (superseded.status === 'superseded') ok('editing approved content marks the submission superseded');
else fail('hash change invalidates approval', JSON.stringify(superseded));

/* ---------------------------------------------------------------- marks */
console.log('\n== marks ==');
const exam = (await q(`insert into college.exams (session_id, class_section_id, subject_id, name, total_marks)
  values ($1,$2,$3,'Midterm',100) returning id`, [session, section, subject])).rows[0].id;
const mark = (await q(`insert into college.marks (exam_id, student_id, obtained) values ($1,$2,55) returning id`,
  [exam, student])).rows[0].id;
await q(`update college.marks set is_published = true, grade = 'C' where id = $1`, [mark]);
await expectError('published marks cannot be edited',
  `update college.marks set obtained = 95 where id = $1`, [mark]);
await expectError('published marks cannot be unpublished',
  `update college.marks set is_published = false where id = $1`, [mark]);
await expectError('marks above the paper total are rejected',
  `insert into college.marks (exam_id, student_id, obtained) values ($1,$2,555)`, [exam, otherStudent]);
await expectError('negative marks are rejected by the check constraint',
  `insert into college.marks (exam_id, student_id, obtained) values ($1,$2,-5)`, [exam, otherStudent]);

/* ---------------------------------------------------------------- attendance */
console.log('\n== attendance ==');
await q(`insert into college.class_attendance (student_id, class_section_id, attendance_date, period, status)
  values ($1,$2,'2027-03-02',2,'present')`, [student, section]);
await expectError('a second attendance row for the same student, class, day and period is rejected',
  `insert into college.class_attendance (student_id, class_section_id, attendance_date, period, status)
   values ($1,$2,'2027-03-02',2,'late')`, [student, section]);

/* ---------------------------------------------------------------- audit */
console.log('\n== audit trail ==');
const audit = await one(`select count(*)::int as n from college.audit_log where table_name in ('invoices','payments','marks')`);
if (audit.n >= 4) ok(`audit_log captured ${audit.n} rows for invoices, payments and marks`);
else fail('audit rows', `only ${audit.n}`);

/* ---------------------------------------------------------------- extra seed for the new policies */
console.log('\n== seed for attendance events and approvals ==');
await q(`insert into college.attendance_devices (device_name, device_type, location)
  values ('Gate 1','gate','Main entrance')`);
await q(`insert into college.attendance_events (person_id, event_type, method)
  values ($1,'check_in','manual'), ($2,'check_in','manual')`, [personStudent, personOther]);
const ownSubmission = (await q(`insert into college.academic_submissions
    (submission_kind, entity_type, entity_id, submitted_by, content_hash)
  values ('academic_change','person',$1,$2, encode(sha256('change-1'::bytea),'hex'))
  returning id`, [personStudent, studentUser])).rows[0].id;
await q(`insert into college.academic_approval_steps (submission_id, stage, decision, decision_by, decision_at)
  values ($1,'teacher','approved',$2, now())`, [ownSubmission, principalUser]);
await q(`insert into college.academic_approval_steps (submission_id, stage)
  values ($1,'coordinator')`, [ownSubmission]);
ok('seeded two gate scans and a student-owned submission with approval steps');

/* ---------------------------------------------------------------- RLS */
console.log('\n== RLS as a student ==');
await db.exec(`set role authenticated`);
await q(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
  [studentUser, JSON.stringify({ sub: studentUser, app_metadata: { role: 'student' } })]);
const ownInvoices = await q(`select invoice_no from college.invoices`);
if (ownInvoices.rows.length === 1 && ownInvoices.rows[0].invoice_no === 'INV-1') ok('student sees only their own invoice');
else fail('student invoice isolation', JSON.stringify(ownInvoices.rows));
const allMarks = await q(`select obtained from college.marks`);
if (allMarks.rows.length === 1) ok('student sees only their own published marks');
else fail('student marks isolation', JSON.stringify(allMarks.rows));
const ownEvents = await q(`select event_type from college.attendance_events`);
if (ownEvents.rows.length === 1) ok('student sees only their own gate scans');
else fail('student attendance event isolation', JSON.stringify(ownEvents.rows));
const ownSteps = await q(`select submission_id, stage from college.academic_approval_steps order by stage`);
const onlyOwn = ownSteps.rows.length === 2 && ownSteps.rows.every((r) => r.submission_id === ownSubmission);
if (onlyOwn) ok('student sees the approval steps of their own submission only');
else fail('approval step isolation', JSON.stringify(ownSteps.rows));

// RLS does not raise on an UPDATE it filters out: it simply matches no rows. Check both.
const upd = await q(`update college.invoices set total_amount = 1 where invoice_no = 'INV-1' returning id`);
const invoiceAmount = await one(`select total_amount from college.invoices where invoice_no = 'INV-1'`);
if (upd.rows.length === 0 && Number(invoiceAmount.total_amount) === 10000) ok('student cannot update an invoice (0 rows matched, value unchanged)');
else fail('student update protection', `rows=${upd.rows.length} amount=${invoiceAmount?.total_amount}`);
const del = await q(`delete from college.invoices where invoice_no = 'INV-1' returning id`);
if (del.rows.length === 0) ok('student cannot delete an invoice');
else fail('student delete protection', `deleted ${del.rows.length} row(s)`);
try {
  await q(`insert into college.payments (receipt_no, student_id, amount) values ('RCP-FAKE',$1,10)`, [student]);
  fail('student cannot insert a payment', 'insert was allowed');
} catch (e) {
  ok('student cannot insert a payment -> ' + String(e.message).slice(0, 60));
}

await q(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
  [guardianUser, JSON.stringify({ sub: guardianUser, app_metadata: { role: 'guardian' } })]);
const beforeLink = await q(`select invoice_no from college.invoices`);
if (beforeLink.rows.length === 0) ok('an unverified guardian sees no invoices');
else fail('unverified guardian isolation', JSON.stringify(beforeLink.rows));
await db.exec(`reset role`);
await q(`insert into college.parent_student_links (guardian_id, student_id, verification_status, verified_by, verified_at)
  values ($1,$2,'verified',$3, now())`, [guardian, student, principalUser]);
await db.exec(`set role authenticated`);
await q(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
  [guardianUser, JSON.stringify({ sub: guardianUser, app_metadata: { role: 'guardian' } })]);
const afterLink = await q(`select invoice_no from college.invoices`);
if (afterLink.rows.length === 1) ok('a verified guardian sees the linked child invoice');
else fail('verified guardian access', JSON.stringify(afterLink.rows));

await q(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
  [otherStudentUser, JSON.stringify({ sub: otherStudentUser, app_metadata: { role: 'student' } })]);
const otherInvoices = await q(`select invoice_no from college.invoices`);
if (otherInvoices.rows.length === 0) ok('a second student cannot see the first student invoice');
else fail('cross-student isolation', JSON.stringify(otherInvoices.rows));

await q(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
  [teacherUser, JSON.stringify({ sub: teacherUser, app_metadata: { role: 'teacher' } })]);
const staffInvoices = await q(`select invoice_no from college.invoices`);
if (staffInvoices.rows.length === 1) ok('staff read every invoice');
else fail('staff access', JSON.stringify(staffInvoices.rows));
const staffAudit = await one(`select count(*)::int as n from college.audit_log`);
if (staffAudit.n > 0) ok(`staff can read the audit log (${staffAudit.n} rows)`);
else fail('staff audit read', JSON.stringify(staffAudit));
try {
  await q(`update college.audit_log set action = 'tampered'`);
  fail('audit log cannot be updated', 'the update was allowed');
} catch (e) {
  ok('audit log cannot be updated -> ' + String(e.message).slice(0, 60));
}
try {
  await q(`delete from college.audit_log`);
  fail('audit log cannot be deleted', 'the delete was allowed');
} catch (e) {
  ok('audit log cannot be deleted -> ' + String(e.message).slice(0, 60));
}

// Auditing must stay trustworthy: staff may not insert a row of their own, while the
// SECURITY DEFINER trigger keeps writing rows for real business changes.
const auditBefore = await one(`select count(*)::int as n from college.audit_log`);
try {
  await q(`insert into college.audit_log (actor, table_name, row_id, action)
           values ((select auth.uid()), 'invoices', null, 'forged')`);
  fail('staff cannot insert audit rows', 'the insert was allowed');
} catch (e) {
  ok('staff cannot insert audit rows -> ' + String(e.message).slice(0, 60));
}
const auditAfterForge = await one(`select count(*)::int as n from college.audit_log`);
if (auditAfterForge.n === auditBefore.n) ok('the failed insert left the trail unchanged');
else fail('trail unchanged after the failed insert', `${auditBefore.n} -> ${auditAfterForge.n}`);

await q(`insert into college.invoices (invoice_no, student_id, session_id, due_date, total_amount)
         values ('INV-STAFF-1',$1,$2,'2027-05-15',500)`, [student, session]);
const auditAfterWork = await one(`select count(*)::int as n from college.audit_log`);
if (auditAfterWork.n === auditBefore.n + 1)
  ok('a real invoice written by staff still produced an audit row (trigger works)');
else fail('trigger still audits business writes', `${auditBefore.n} -> ${auditAfterWork.n}`);

await db.exec(`reset role`);

/* ---------------------------------------------------------------- append-only audit */
// The revoke covers the API roles; this checks the trigger, so even the table owner cannot rewrite
// history without deliberately disabling it.
console.log('\n== audit log is append-only for everyone ==');
try {
  await q(`update college.audit_log set action = 'tampered' where id = (select min(id) from college.audit_log)`);
  fail('owner cannot update the audit log', 'the update was allowed');
} catch (e) {
  ok('owner cannot update the audit log -> ' + String(e.message).slice(0, 60));
}
try {
  await q(`delete from college.audit_log where id = (select min(id) from college.audit_log)`);
  fail('owner cannot delete from the audit log', 'the delete was allowed');
} catch (e) {
  ok('owner cannot delete from the audit log -> ' + String(e.message).slice(0, 60));
}
const afterAttempts = await one(`select count(*)::int as n from college.audit_log`);
if (afterAttempts.n > 0) ok(`the audit trail survived the attempts (${afterAttempts.n} rows)`);
else fail('audit trail intact', JSON.stringify(afterAttempts));

/* ---------------------------------------------------------------- report */
console.log(`\n== result ==\n  passed: ${pass}\n  failed: ${failures.length}`);
if (failures.length) {
  failures.forEach((f) => console.log('  - ' + f));
  process.exitCode = 1;
}
await db.close();
