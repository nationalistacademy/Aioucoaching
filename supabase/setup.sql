-- ===========================================================================
-- AIOU Coaching — one-paste Supabase setup
-- ===========================================================================
--
-- Everything the SaaS app needs in the database, in a single file, in migration order:
--
--   1. 20261028000000_harden_lms_enrollment_and_quiz_writes.sql
--   2. 20261126115928_phase1_profile_preferences_security_hardening.sql
--   3. 20261128120000_college_management_core.sql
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


-- ===========================================================================
-- 1/5  supabase/migrations/20261028000000_harden_lms_enrollment_and_quiz_writes.sql
-- ===========================================================================
-- LMS security hardening: keep enrollment grants and quiz records server-controlled.
--
-- Guarded on purpose. enrollments, quiz_attempts, quiz_answers and private.quiz_question_keys are
-- created outside this repository, so a project that never ran the old LMS (a fresh project that
-- only needs the college schema) has none of them. Each block checks for its objects first: where
-- they exist the hardening applies exactly as before, where they are missing the block is skipped
-- with a NOTICE and the rest of the file still applies.

-- These helpers only need the caller's JWT.
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = public
as $function$
  select coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','teacher'), false);
$function$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------------ enrollments
do $enrollments$
begin
  if to_regclass('public.enrollments') is null then
    raise notice 'LMS hardening: public.enrollments is absent — skipped is_enrolled() and its policies.';
    return;
  end if;

  create or replace function public.is_enrolled(p_course_id uuid)
  returns boolean
  language sql
  stable
  security invoker
  set search_path = public
  as $fn$
    select exists (
      select 1
      from public.enrollments e
      where e.course_id = p_course_id
        and e.student_id = (select auth.uid())
        and e.status = 'active'
    );
  $fn$;

  -- Only staff can create or change enrollment state.
  drop policy if exists enrollments_own_insert on public.enrollments;
  drop policy if exists enrollments_own_update on public.enrollments;
  drop policy if exists enrollments_admin_insert on public.enrollments;
  drop policy if exists enrollments_admin_update on public.enrollments;

  create policy enrollments_admin_insert
  on public.enrollments
  for insert to authenticated
  with check (public.is_admin());

  create policy enrollments_admin_update
  on public.enrollments
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

  revoke execute on function public.is_enrolled(uuid) from public, anon;
  grant execute on function public.is_enrolled(uuid) to authenticated;
end
$enrollments$;

-- ------------------------------------------------------------------ quiz writes
-- Quiz attempts and answers are written only by the server-side grading RPC.
do $quiz$
begin
  if to_regclass('public.quiz_attempts') is null then
    raise notice 'LMS hardening: public.quiz_attempts is absent — skipped its policy and grants.';
  else
    drop policy if exists attempts_own_insert on public.quiz_attempts;

    revoke insert on table public.quiz_attempts from authenticated;
    revoke insert (quiz_id, student_id, submitted_at) on table public.quiz_attempts from authenticated;
  end if;

  if to_regclass('public.quiz_answers') is null then
    raise notice 'LMS hardening: public.quiz_answers is absent — skipped its policy and grants.';
  else
    drop policy if exists answers_own_insert on public.quiz_answers;

    revoke insert on table public.quiz_answers from authenticated;
    revoke insert (attempt_id, question_id, answer) on table public.quiz_answers from authenticated;
  end if;
end
$quiz$;

-- ------------------------------------------------------------------ grading RPC and answer keys
do $grading$
begin
  if to_regprocedure('private.submit_quiz_attempt(uuid, jsonb)') is null then
    raise notice 'LMS hardening: private.submit_quiz_attempt is absent — skipped the public wrapper.';
    return;
  end if;

  -- Authenticated public RPC; internal grading routine remains in private schema.
  create or replace function public.submit_quiz_attempt(p_quiz_id uuid, p_answers jsonb)
  returns table(attempt_id uuid, score numeric, max_score numeric, percentage numeric)
  language plpgsql
  security invoker
  set search_path = pg_catalog, public, private
  as $fn$
  begin
    if auth.uid() is null then
      raise exception 'Authentication required';
    end if;
    return query select * from private.submit_quiz_attempt(p_quiz_id, p_answers);
  end;
  $fn$;

  grant usage on schema private to authenticated;
  revoke execute on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
  grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;

  -- Correct answers remain inaccessible to API roles; the grading routine owner retains access.
  if to_regclass('private.quiz_question_keys') is null then
    raise notice 'LMS hardening: private.quiz_question_keys is absent — nothing to revoke.';
  else
    revoke all on table private.quiz_question_keys from public, anon, authenticated;
  end if;
end
$grading$;

-- ===========================================================================
-- 2/5  supabase/migrations/20261126115928_phase1_profile_preferences_security_hardening.sql
-- ===========================================================================
-- AIOU Coaching Phase 1: profile preferences, least-privilege access,
-- question-bank answer-key protection, RLS plan caching, and FK indexes.
-- Applied to project tjfqkawhojobdartjoki on 2026-11-26.
-- Idempotent so it can also be replayed by a future environment.

begin;

alter table public.profiles
  add column if not exists theme text not null default 'Orangutan Orange',
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_sms boolean not null default true,
  add column if not exists notify_app boolean not null default true;

alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check
  check (theme = any (array[
    'Orangutan Orange', 'Colorate Gray', 'Patina Green',
    'Brown Boots', 'Cyan Blue', 'AIOU Blue'
  ]));

revoke all on table public.profiles from anon;
revoke insert, delete, truncate, references, trigger on table public.profiles from authenticated;
grant select on table public.profiles to authenticated;
revoke update on table public.profiles from authenticated;
grant update (
  full_name, programme, phone_number, postal_address,
  guardian_name, guardian_phone, guardian_relation, nic_number,
  avatar_path, theme, notify_email, notify_sms, notify_app, updated_at
) on table public.profiles to authenticated;

drop policy if exists questions_read_published on public.question_bank;
create policy questions_read_published
  on public.question_bank
  for select to authenticated
  using (is_published = true or (select private.is_admin()));

revoke select on table public.question_bank from anon, authenticated;
grant select (
  id, course_code, question, options, difficulty, source_url,
  is_published, created_at
) on table public.question_bank to authenticated;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists profiles_update_self_or_admin on public.profiles;
create policy profiles_update_self_or_admin on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (
    (id = (select auth.uid()) and role = 'student')
    or (select private.is_admin())
  );

drop policy if exists semesters_owner_all on public.semesters;
create policy semesters_owner_all on public.semesters
  for all to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists records_owner_all on public.academic_records;
create policy records_owner_all on public.academic_records
  for all to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists plans_owner_all on public.study_plans;
create policy plans_owner_all on public.study_plans
  for all to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists attendance_owner_all on public.attendance_logs;
create policy attendance_owner_all on public.attendance_logs
  for all to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists submissions_owner_all on public.assignment_submissions;
create policy submissions_owner_all on public.assignment_submissions
  for all to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

create index if not exists academic_records_semester_id_idx on public.academic_records(semester_id);
create index if not exists assignment_submissions_user_id_idx on public.assignment_submissions(user_id);
create index if not exists attendance_logs_user_id_idx on public.attendance_logs(user_id);
create index if not exists study_plans_user_id_idx on public.study_plans(user_id);

commit;

-- ===========================================================================
-- 3/5  supabase/migrations/20261128120000_college_management_core.sql
-- ===========================================================================
-- College management core schema — the data layer behind the SaaS blueprint.
--
-- Answers the ten open gaps in the planning ER diagram (docs/COLLEGE-MANAGEMENT-SCHEMA.md).
-- Additive and re-runnable: create table if not exists, drop policy before create policy.
-- Lives in its own schema so the LMS tables in public are untouched.

create schema if not exists college;
-- No extension is required: gen_random_uuid() and sha256() are core since PostgreSQL 13/11.

-- ---------------------------------------------------------------- types
do $$ begin create type college.person_type as enum ('student','staff','guardian');
exception when duplicate_object then null; end $$;
do $$ begin create type college.attendance_status as enum ('present','absent','late','leave','excused');
exception when duplicate_object then null; end $$;
do $$ begin create type college.submission_kind as enum ('result','exam_paper','academic_change');
exception when duplicate_object then null; end $$;
do $$ begin create type college.approval_stage as enum ('teacher','coordinator','principal');
exception when duplicate_object then null; end $$;
do $$ begin create type college.approval_decision as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;
do $$ begin create type college.invoice_status as enum ('draft','issued','part_paid','paid','void');
exception when duplicate_object then null; end $$;
do $$ begin create type college.payment_status as enum ('received','reversed');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- helpers
create or replace function college.touch_updated_at()
returns trigger language plpgsql as $fn$
begin
  new.updated_at := now();
  return new;
end;
$fn$;

create or replace function college.current_role()
returns text language sql stable security invoker set search_path = college, public as $fn$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', 'anon');
$fn$;

create or replace function college.is_staff()
returns boolean language sql stable security invoker set search_path = college, public as $fn$
  select college.current_role() in ('admin','principal','coordinator','teacher','accounts');
$fn$;

create or replace function college.is_admin()
returns boolean language sql stable security invoker set search_path = college, public as $fn$
  select college.current_role() in ('admin','principal');
$fn$;

-- ---------------------------------------------------------------- academic structure
create table if not exists college.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  constraint academic_sessions_range check (ends_on > starts_on)
);
create unique index if not exists academic_sessions_one_current
  on college.academic_sessions (is_current) where is_current;

create table if not exists college.programmes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  level text not null check (level in ('matric','fa','ba','bs','bba','ma','ms','phd')),
  department text,
  is_active boolean not null default true
);

create table if not exists college.class_sections (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references college.programmes(id) on delete restrict,
  session_id uuid not null references college.academic_sessions(id) on delete restrict,
  semester smallint not null check (semester between 1 and 12),
  section text not null default 'A',
  shift text not null default 'morning' check (shift in ('morning','evening')),
  room text,
  capacity smallint check (capacity is null or capacity > 0),
  advisor_id uuid,
  created_at timestamptz not null default now(),
  unique (programme_id, session_id, semester, section, shift)
);

create table if not exists college.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  credit_hours smallint not null default 3 check (credit_hours between 1 and 12),
  programme_id uuid references college.programmes(id) on delete set null
);

-- ---------------------------------------------------------------- people
create table if not exists college.people (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references auth.users(id) on delete set null,
  person_type college.person_type not null,
  full_name text not null,
  father_name text,
  cnic text,
  phone text,
  email text,
  status text not null default 'active' check (status in ('active','inactive','graduated','left')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists people_profile_idx on college.people (profile_id);

create table if not exists college.students (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null unique references college.people(id) on delete cascade,
  roll_no text unique,
  programme_id uuid references college.programmes(id) on delete set null,
  admission_session_id uuid references college.academic_sessions(id) on delete set null,
  current_section_id uuid references college.class_sections(id) on delete set null,
  status text not null default 'active' check (status in ('active','graduated','left','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists college.staff (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null unique references college.people(id) on delete cascade,
  employee_no text unique,
  designation text not null,
  department text,
  joined_on date,
  status text not null default 'active' check (status in ('active','inactive','left')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists college.guardians (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null unique references college.people(id) on delete cascade,
  occupation text,
  created_at timestamptz not null default now()
);

create table if not exists college.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references college.guardians(id) on delete cascade,
  student_id uuid not null references college.students(id) on delete cascade,
  relation text not null default 'father' check (relation in ('father','mother','brother','sister','uncle','aunt','other')),
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected','revoked')),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (guardian_id, student_id)
);

create table if not exists college.class_enrollments (
  id uuid primary key default gen_random_uuid(),
  class_section_id uuid not null references college.class_sections(id) on delete cascade,
  student_id uuid not null references college.students(id) on delete cascade,
  session_id uuid not null references college.academic_sessions(id) on delete restrict,
  status text not null default 'active' check (status in ('active','dropped','completed')),
  enrolled_at timestamptz not null default now(),
  unique (class_section_id, student_id)
);

create table if not exists college.id_cards (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references college.people(id) on delete cascade,
  qr_token_hash text not null unique,
  issued_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active' check (status in ('active','expired','revoked','replaced')),
  constraint id_cards_expiry check (expires_at is null or expires_at > issued_at)
);

-- Identity helpers read the tables above, so they are created only once those exist.
create or replace function college.my_person_id()
returns uuid language sql stable security definer set search_path = college, public as $fn$
  select p.id from college.people p where p.profile_id = (select auth.uid()) limit 1;
$fn$;

create or replace function college.my_student_id()
returns uuid language sql stable security definer set search_path = college, public as $fn$
  select s.id from college.students s where s.person_id = college.my_person_id() limit 1;
$fn$;

create or replace function college.is_guardian_of(p_student uuid)
returns boolean language sql stable security definer set search_path = college, public as $fn$
  select exists (
    select 1
    from college.parent_student_links l
    join college.guardians g on g.id = l.guardian_id
    where l.student_id = p_student
      and l.verification_status = 'verified'
      and g.person_id = college.my_person_id()
  );
$fn$;

-- ---------------------------------------------------------------- attendance
create table if not exists college.attendance_devices (
  id uuid primary key default gen_random_uuid(),
  device_name text not null,
  device_type text not null check (device_type in ('gate','classroom','mobile')),
  location text,
  api_key_hash text,
  status text not null default 'active' check (status in ('active','disabled','maintenance')),
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists college.attendance_events (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references college.people(id) on delete cascade,
  event_at timestamptz not null default now(),
  event_type text not null check (event_type in ('check_in','check_out','correction')),
  method text not null default 'qr' check (method in ('qr','manual')),
  device_id uuid references college.attendance_devices(id) on delete set null,
  recorded_by uuid references auth.users(id) on delete set null,
  review_status text not null default 'auto' check (review_status in ('auto','pending','approved','rejected')),
  note text
);
-- timestamptz -> date is not immutable (it depends on the session time zone), so the index
-- keys on the raw timestamp; day filters still use it via a range scan.
create index if not exists attendance_events_person_time
  on college.attendance_events (person_id, event_at desc);

create table if not exists college.class_attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references college.students(id) on delete cascade,
  class_section_id uuid not null references college.class_sections(id) on delete cascade,
  attendance_date date not null,
  period smallint not null default 0 check (period between 0 and 12),
  status college.attendance_status not null default 'present',
  check_in_at timestamptz,
  check_out_at timestamptz,
  method text not null default 'manual' check (method in ('qr','manual')),
  source_event_id uuid references college.attendance_events(id) on delete set null,
  marked_by uuid references auth.users(id) on delete set null,
  remarks text,
  created_at timestamptz not null default now(),
  unique (student_id, class_section_id, attendance_date, period)
);
create index if not exists class_attendance_section_day
  on college.class_attendance (class_section_id, attendance_date);

-- ---------------------------------------------------------------- fees
create table if not exists college.fee_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text
);

create table if not exists college.fee_structures (
  id uuid primary key default gen_random_uuid(),
  class_section_id uuid not null references college.class_sections(id) on delete cascade,
  session_id uuid not null references college.academic_sessions(id) on delete restrict,
  fee_category_id uuid not null references college.fee_categories(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  frequency text not null default 'per_semester'
    check (frequency in ('monthly','per_semester','annual','one_time')),
  due_day smallint check (due_day is null or due_day between 1 and 28),
  unique (class_section_id, session_id, fee_category_id)
);

create table if not exists college.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique,
  student_id uuid not null references college.students(id) on delete restrict,
  session_id uuid not null references college.academic_sessions(id) on delete restrict,
  issue_date date not null default current_date,
  due_date date not null,
  total_amount numeric(12,2) not null check (total_amount > 0),
  status college.invoice_status not null default 'issued',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint invoices_due_after_issue check (due_date >= issue_date)
);
create index if not exists invoices_student_idx on college.invoices (student_id, status);

create table if not exists college.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references college.invoices(id) on delete cascade,
  fee_category_id uuid references college.fee_categories(id) on delete set null,
  description text not null,
  amount numeric(12,2) not null check (amount > 0)
);

create table if not exists college.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  student_id uuid not null references college.students(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null default 'cash'
    check (payment_method in ('cash','bank','jazzcash','easypaisa','card','other')),
  reference_no text,
  paid_at timestamptz not null default now(),
  received_by uuid references auth.users(id) on delete set null,
  status college.payment_status not null default 'received',
  note text
);
create index if not exists payments_student_idx on college.payments (student_id, paid_at);

create table if not exists college.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references college.payments(id) on delete cascade,
  invoice_id uuid not null references college.invoices(id) on delete cascade,
  allocated_amount numeric(12,2) not null check (allocated_amount > 0),
  unique (payment_id, invoice_id)
);

create table if not exists college.payment_reversals (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references college.payments(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  reason text not null,
  authorised_by uuid references auth.users(id) on delete set null,
  reversed_at timestamptz not null default now()
);

create table if not exists college.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  expense_date date not null default current_date,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- exams and marks
create table if not exists college.exams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references college.academic_sessions(id) on delete restrict,
  class_section_id uuid not null references college.class_sections(id) on delete cascade,
  subject_id uuid not null references college.subjects(id) on delete restrict,
  name text not null,
  exam_date date,
  total_marks numeric(6,2) not null default 100 check (total_marks > 0),
  weightage numeric(5,2) check (weightage is null or (weightage > 0 and weightage <= 100)),
  status text not null default 'scheduled' check (status in ('scheduled','ongoing','completed','cancelled')),
  unique (class_section_id, subject_id, name)
);

create table if not exists college.marks (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references college.exams(id) on delete cascade,
  student_id uuid not null references college.students(id) on delete cascade,
  obtained numeric(6,2) not null check (obtained >= 0),
  grade text,
  is_published boolean not null default false,
  published_at timestamptz,
  approved_submission_id uuid,
  entered_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (exam_id, student_id)
);

-- ---------------------------------------------------------------- approvals
create table if not exists college.academic_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_kind college.submission_kind not null,
  entity_type text not null,
  entity_id uuid,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  submitted_at timestamptz not null default now(),
  status text not null default 'draft'
    check (status in ('draft','in_review','approved','rejected','published','superseded')),
  current_stage college.approval_stage,
  content_hash text not null default encode(sha256(''::bytea), 'hex'),
  version integer not null default 1 check (version > 0),
  published_at timestamptz,
  payload jsonb
);

create table if not exists college.academic_approval_steps (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references college.academic_submissions(id) on delete cascade,
  stage college.approval_stage not null,
  assigned_role text not null default 'teacher',
  assigned_user_id uuid references auth.users(id) on delete set null,
  decision college.approval_decision not null default 'pending',
  decision_by uuid references auth.users(id) on delete set null,
  decision_at timestamptz,
  comments text,
  content_hash_at_decision text,
  unique (submission_id, stage)
);

create table if not exists college.academic_change_logs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references college.academic_submissions(id) on delete cascade,
  field_name text not null,
  old_value text,
  new_value text,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);

create table if not exists college.audit_log (
  id bigserial primary key,
  actor uuid,
  table_name text not null,
  row_id uuid,
  action text not null,
  before jsonb,
  after jsonb,
  at timestamptz not null default now()
);
create index if not exists audit_log_table_idx on college.audit_log (table_name, at desc);

-- ---------------------------------------------------------------- rule triggers
create or replace function college.guard_self_approval()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
declare v_submitter uuid;
begin
  if new.decision_by is null then
    return new;
  end if;
  select s.submitted_by into v_submitter
  from college.academic_submissions s
  where s.id = new.submission_id;
  if v_submitter is not null and v_submitter = new.decision_by then
    raise exception 'A submitter cannot approve their own submission';
  end if;
  if new.decision <> 'pending' and new.content_hash_at_decision is null then
    select s.content_hash into new.content_hash_at_decision
    from college.academic_submissions s
    where s.id = new.submission_id;
  end if;
  return new;
end;
$fn$;

create or replace function college.guard_publish()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
begin
  if new.status = 'published' and coalesce(old.status, '') <> 'published' then
    if not exists (
      select 1 from college.academic_approval_steps st
      where st.submission_id = new.id
        and st.stage = 'principal'
        and st.decision = 'approved'
        and st.content_hash_at_decision = new.content_hash
    ) then
      raise exception 'Publishing needs a principal approval for the current content hash';
    end if;
    new.published_at := now();
  end if;
  if coalesce(old.status, '') = 'published' and new.content_hash <> old.content_hash then
    new.status := 'superseded';
    new.published_at := old.published_at;
  end if;
  return new;
end;
$fn$;

create or replace function college.guard_mark_range()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
declare v_total numeric(6,2);
begin
  select e.total_marks into v_total from college.exams e where e.id = new.exam_id;
  if v_total is not null and new.obtained > v_total then
    raise exception 'Marks (%) cannot exceed the paper total (%)', new.obtained, v_total;
  end if;
  return new;
end;
$fn$;

create or replace function college.lock_published_marks()
returns trigger language plpgsql as $fn$
begin
  if old.is_published and not new.is_published then
    raise exception 'Published marks cannot be unpublished directly; issue a correction submission';
  end if;
  if old.is_published and (new.obtained is distinct from old.obtained or new.grade is distinct from old.grade) then
    raise exception 'Published marks are immutable; submit a correction instead';
  end if;
  return new;
end;
$fn$;

create or replace function college.guard_allocation_total()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
declare v_total numeric(12,2); v_allocated numeric(12,2);
begin
  select i.total_amount into v_total from college.invoices i where i.id = new.invoice_id;
  select coalesce(sum(a.allocated_amount), 0) into v_allocated
  from college.payment_allocations a
  where a.invoice_id = new.invoice_id
    and a.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  if v_allocated + new.allocated_amount > v_total then
    raise exception 'Allocations (%) exceed the invoice total (%)', v_allocated + new.allocated_amount, v_total;
  end if;
  return new;
end;
$fn$;

create or replace function college.guard_reversal()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
declare v_amount numeric(12,2); v_status college.payment_status;
begin
  select p.amount, p.status into v_amount, v_status from college.payments p where p.id = new.payment_id;
  if v_status is null then
    raise exception 'Payment % does not exist', new.payment_id;
  end if;
  if v_status = 'reversed' then
    raise exception 'This payment is already reversed';
  end if;
  if new.amount > v_amount then
    raise exception 'Reversal (%) is larger than the payment (%)', new.amount, v_amount;
  end if;
  update college.payments set status = 'reversed' where id = new.payment_id;
  return new;
end;
$fn$;

create or replace function college.write_audit()
returns trigger language plpgsql security definer set search_path = college, public as $fn$
declare v_before jsonb; v_after jsonb; v_row uuid;
begin
  if tg_op = 'DELETE' then
    v_before := to_jsonb(old); v_after := null; v_row := (to_jsonb(old) ->> 'id')::uuid;
  elsif tg_op = 'UPDATE' then
    v_before := to_jsonb(old); v_after := to_jsonb(new); v_row := (to_jsonb(new) ->> 'id')::uuid;
  else
    v_before := null; v_after := to_jsonb(new); v_row := (to_jsonb(new) ->> 'id')::uuid;
  end if;
  insert into college.audit_log (actor, table_name, row_id, action, before, after)
  values ((select auth.uid()), tg_table_name, v_row, tg_op, v_before, v_after);
  return coalesce(new, old);
end;
$fn$;

-- attach triggers (drop first so the migration can be re-run)
drop trigger if exists trg_people_touch on college.people;
create trigger trg_people_touch before update on college.people
  for each row execute function college.touch_updated_at();

drop trigger if exists trg_students_touch on college.students;
create trigger trg_students_touch before update on college.students
  for each row execute function college.touch_updated_at();

drop trigger if exists trg_staff_touch on college.staff;
create trigger trg_staff_touch before update on college.staff
  for each row execute function college.touch_updated_at();

drop trigger if exists trg_marks_touch on college.marks;
create trigger trg_marks_touch before update on college.marks
  for each row execute function college.touch_updated_at();

drop trigger if exists trg_steps_self_approval on college.academic_approval_steps;
create trigger trg_steps_self_approval before insert or update on college.academic_approval_steps
  for each row execute function college.guard_self_approval();

drop trigger if exists trg_submissions_publish on college.academic_submissions;
create trigger trg_submissions_publish before update on college.academic_submissions
  for each row execute function college.guard_publish();

drop trigger if exists trg_marks_locked on college.marks;
create trigger trg_marks_locked before update on college.marks
  for each row execute function college.lock_published_marks();

drop trigger if exists trg_marks_range on college.marks;
create trigger trg_marks_range before insert or update on college.marks
  for each row execute function college.guard_mark_range();

drop trigger if exists trg_allocation_total on college.payment_allocations;
create trigger trg_allocation_total before insert or update on college.payment_allocations
  for each row execute function college.guard_allocation_total();

drop trigger if exists trg_reversal_guard on college.payment_reversals;
create trigger trg_reversal_guard before insert on college.payment_reversals
  for each row execute function college.guard_reversal();

drop trigger if exists trg_audit_invoices on college.invoices;
create trigger trg_audit_invoices after insert or update or delete on college.invoices
  for each row execute function college.write_audit();

drop trigger if exists trg_audit_payments on college.payments;
create trigger trg_audit_payments after insert or update or delete on college.payments
  for each row execute function college.write_audit();

drop trigger if exists trg_audit_marks on college.marks;
create trigger trg_audit_marks after insert or update or delete on college.marks
  for each row execute function college.write_audit();

-- The audit trail is append-only: no update, no delete, whoever is asking.
create or replace function college.deny_audit_mutation()
returns trigger language plpgsql as $fn$
begin
  raise exception 'college.audit_log is append-only (attempted %)', tg_op;
end;
$fn$;

drop trigger if exists trg_audit_append_only on college.audit_log;
create trigger trg_audit_append_only before update or delete on college.audit_log
  for each row execute function college.deny_audit_mutation();

-- ---------------------------------------------------------------- RLS
-- Staff roles get full access on every table; students and guardians get read access to their own
-- rows on top of that. Policies are created in a loop so a new table cannot be forgotten.
do $do$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'college' loop
    execute format('alter table college.%I enable row level security', t);
    execute format('drop policy if exists staff_full_access on college.%I', t);
    execute format(
      'create policy staff_full_access on college.%I for all to authenticated using (college.is_staff()) with check (college.is_staff())',
      t);
  end loop;
end;
$do$;

drop policy if exists student_self_read on college.students;
create policy student_self_read on college.students
  for select to authenticated using (person_id = college.my_person_id());

drop policy if exists student_own_enrollments on college.class_enrollments;
create policy student_own_enrollments on college.class_enrollments
  for select to authenticated using (student_id = college.my_student_id());

drop policy if exists student_own_attendance on college.class_attendance;
create policy student_own_attendance on college.class_attendance
  for select to authenticated using (student_id = college.my_student_id());

drop policy if exists student_own_invoices on college.invoices;
create policy student_own_invoices on college.invoices
  for select to authenticated using (student_id = college.my_student_id());

drop policy if exists student_own_payments on college.payments;
create policy student_own_payments on college.payments
  for select to authenticated using (student_id = college.my_student_id());

drop policy if exists student_published_marks on college.marks;
create policy student_published_marks on college.marks
  for select to authenticated using (is_published and student_id = college.my_student_id());

drop policy if exists student_own_submissions on college.academic_submissions;
create policy student_own_submissions on college.academic_submissions
  for select to authenticated using (submitted_by = (select auth.uid()));

drop policy if exists student_own_id_cards on college.id_cards;
create policy student_own_id_cards on college.id_cards
  for select to authenticated using (person_id = college.my_person_id());

drop policy if exists guardian_child_invoices on college.invoices;
create policy guardian_child_invoices on college.invoices
  for select to authenticated using (college.is_guardian_of(student_id));

drop policy if exists guardian_child_attendance on college.class_attendance;
create policy guardian_child_attendance on college.class_attendance
  for select to authenticated using (college.is_guardian_of(student_id));

drop policy if exists guardian_child_marks on college.marks;
create policy guardian_child_marks on college.marks
  for select to authenticated using (is_published and college.is_guardian_of(student_id));

-- A student can see the gate scans behind their own attendance rows.
drop policy if exists student_own_attendance_events on college.attendance_events;
create policy student_own_attendance_events on college.attendance_events
  for select to authenticated using (person_id = college.my_person_id());

-- A submitter can follow the approval steps on their own submission.
drop policy if exists submitter_own_approval_steps on college.academic_approval_steps;
create policy submitter_own_approval_steps on college.academic_approval_steps
  for select to authenticated using (
    exists (
      select 1
      from college.academic_submissions s
      where s.id = submission_id
        and s.submitted_by = (select auth.uid())
    )
  );

-- audit_log gets read/insert instead of the staff FOR ALL policy the loop creates: rewriting or
-- removing an audit row must be impossible, not merely unlikely.
drop policy if exists staff_full_access on college.audit_log;
drop policy if exists audit_log_staff_read on college.audit_log;
create policy audit_log_staff_read on college.audit_log
  for select to authenticated using (college.is_staff());

-- No insert policy either: audit rows are written only by write_audit(), which runs as the table
-- owner (SECURITY DEFINER). A staff member must not be able to fabricate a row that looks like
-- system history. The drop below removes the policy from databases that already have it.
drop policy if exists audit_log_staff_insert on college.audit_log;

-- ---------------------------------------------------------------- grants
grant usage on schema college to anon, authenticated;
grant select, insert, update, delete on all tables in schema college to authenticated;
grant usage, select on all sequences in schema college to authenticated;

-- Belt and braces on top of the policies and the trigger above.
revoke update, delete on college.audit_log from authenticated;

alter default privileges in schema college grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema college grant usage, select on sequences to authenticated;

comment on schema college is 'College management SaaS core: academic structure, people, attendance, fees, approvals. See docs/COLLEGE-MANAGEMENT-SCHEMA.md';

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
