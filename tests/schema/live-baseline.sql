-- Stand-in for tables that exist in the live Supabase project but are not created by any migration
-- in this repository. The two older migrations (harden_lms_* and phase1_*) alter and protect these
-- objects, so the harness needs them to apply those migrations at all.
--
-- This is deliberately a *minimal shape*, not a copy of production: only the columns, keys and
-- objects those migrations touch. It proves the migrations run and do what they claim (policies
-- created, privileges revoked) — it does not prove production matches this sketch.

-- ------------------------------------------------------------------ identity and academic data
create table public.profiles (
  id uuid primary key,
  role text not null default 'student',
  full_name text,
  programme text,
  phone_number text,
  postal_address text,
  guardian_name text,
  guardian_phone text,
  guardian_relation text,
  nic_number text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  starts_on date,
  ends_on date
);

create table public.academic_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  semester_id uuid references public.semesters(id) on delete set null,
  course_code text,
  grade text
);

create table public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  created_at timestamptz not null default now()
);

create table public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid,
  attended_on date,
  status text
);

create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  assignment_id uuid,
  file_url text,
  submitted_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ question bank
create table public.question_bank (
  id uuid primary key default gen_random_uuid(),
  course_code text,
  question text,
  options jsonb,
  difficulty text,
  source_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ LMS: courses, quizzes
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text,
  title text
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null,
  status text not null default 'active',
  enrolled_at timestamptz not null default now()
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid,
  student_id uuid,
  submitted_at timestamptz,
  score numeric,
  max_score numeric
);

create table public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid references public.quiz_attempts(id) on delete cascade,
  question_id uuid,
  answer text
);

-- ------------------------------------------------------------------ private schema
create schema if not exists private;

create table if not exists private.quiz_question_keys (
  question_id uuid primary key,
  correct_answer text
);

-- Same rule as public.is_admin(), but defined here so the stand-in does not depend on migration order.
create or replace function private.is_admin()
returns boolean
language sql
stable
security invoker
as $fn$
  select coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','teacher'), false);
$fn$;

-- The real grading routine lives in the private schema; the public wrapper calls it.
create or replace function private.submit_quiz_attempt(p_quiz_id uuid, p_answers jsonb)
returns table(attempt_id uuid, score numeric, max_score numeric, percentage numeric)
language plpgsql
security invoker
as $fn$
begin
  raise exception 'stand-in: private.submit_quiz_attempt is not implemented in the test baseline';
end;
$fn$;

-- The live project enables RLS on these tables; the migrations then add policies to them.
alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.academic_records enable row level security;
alter table public.study_plans enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.question_bank enable row level security;
alter table public.enrollments enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;

grant usage on schema public to anon, authenticated;
grant usage on schema private to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
-- The live project lets API roles read the answer keys before the hardening migration revokes it.
grant select on private.quiz_question_keys to authenticated;
