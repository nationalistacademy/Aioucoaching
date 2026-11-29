-- Stand-in for a live Supabase project that never ran the old LMS: it has the identity/academic
-- tables the phase1 migration protects, but NOT enrollments, quiz_attempts, quiz_answers or
-- private.quiz_question_keys. The live project tjfqkawhojobdartjoki is shaped like this, and the
-- LMS hardening migration used to fail on it with 42P01 relation "public.enrollments" does not
-- exist. setup.sql must still apply here.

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

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text,
  title text
);

-- The private schema exists (the phase1 policies call private.is_admin()); the quiz objects in it
-- do not.
create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security invoker
as $fn$
  select coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','teacher'), false);
$fn$;

alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.academic_records enable row level security;
alter table public.study_plans enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.question_bank enable row level security;
alter table public.courses enable row level security;

grant usage on schema public to anon, authenticated;
grant usage on schema private to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
