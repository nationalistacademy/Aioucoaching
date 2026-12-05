-- AIOU Coaching LMS Academy — Phase 1 schema proposal
-- DRAFT ONLY: not a Supabase migration. Do not execute against production.
-- Generate the migration filename with `supabase migration new` when a staging project is ready.

begin;

-- Least-privilege correction for the existing public reference catalog.
-- RLS does not apply to TRUNCATE; these tables are public-read/admin-write only.
revoke all on table public.courses, public.tutor_directory from public, anon, authenticated;
grant select on table public.courses, public.tutor_directory to anon, authenticated;
grant insert, update on table public.courses, public.tutor_directory to authenticated;

-- Paid academy offerings are separate from the existing official AIOU reference catalogue.
create table public.academy_offerings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  summary text not null check (char_length(btrim(summary)) between 10 and 320),
  description text not null default '',
  institution_name text,
  programme_name text,
  course_code text,
  category text not null check (category in ('subject_tutoring','exam_preparation','academic_skills','research_skills','digital_skills')),
  delivery_mode text not null check (delivery_mode in ('live_group','one_to_one','self_paced','hybrid')),
  language text not null default 'Bilingual' check (language in ('English','Urdu','Bilingual','Other')),
  starts_at timestamptz,
  ends_at timestamptz,
  schedule_summary text,
  timezone text not null default 'Asia/Karachi',
  enrollment_opens_at timestamptz,
  enrollment_closes_at timestamptz,
  fee_amount numeric(10,2) not null default 0 check (fee_amount >= 0),
  currency text not null default 'PKR' check (currency = 'PKR'),
  status text not null default 'draft' check (status in ('draft','published','archived','cancelled','completed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academy_offerings_dates_check check (ends_at is null or starts_at is null or ends_at > starts_at),
  constraint academy_offerings_enrollment_window_check check (enrollment_closes_at is null or enrollment_opens_at is null or enrollment_closes_at >= enrollment_opens_at)
);

create index academy_offerings_public_listing_idx
  on public.academy_offerings (status, starts_at, title);
create index academy_offerings_institution_idx
  on public.academy_offerings (institution_name, programme_name);

create table public.academy_enrollment_requests (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.academy_offerings(id) on delete restrict,
  student_id uuid not null references auth.users(id) on delete cascade,
  student_message text check (student_message is null or char_length(student_message) <= 1000),
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academy_enrollment_requests_unique_student unique (offering_id, student_id),
  constraint academy_enrollment_review_pair_check check ((reviewed_by is null) = (reviewed_at is null))
);

create index academy_enrollment_requests_student_idx
  on public.academy_enrollment_requests (student_id, created_at desc);
create index academy_enrollment_requests_offering_status_idx
  on public.academy_enrollment_requests (offering_id, status, created_at);

alter table public.academy_offerings enable row level security;
alter table public.academy_enrollment_requests enable row level security;

-- Explicit minimum grants. New tables may also require Data API exposure in project settings.
revoke all on table public.academy_offerings from public, anon, authenticated;
grant select on table public.academy_offerings to anon, authenticated;
grant insert, update on table public.academy_offerings to authenticated;

revoke all on table public.academy_enrollment_requests from public, anon, authenticated;
grant select, insert, update on table public.academy_enrollment_requests to authenticated;

create policy academy_offerings_public_read
  on public.academy_offerings for select to anon
  using (status = 'published');

create policy academy_offerings_student_read
  on public.academy_offerings for select to authenticated
  using (
    status = 'published'
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy academy_offerings_admin_insert
  on public.academy_offerings for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy academy_offerings_admin_update
  on public.academy_offerings for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy academy_enrollment_requests_read_own_or_admin
  on public.academy_enrollment_requests for select to authenticated
  using (
    student_id = (select auth.uid())
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy academy_enrollment_requests_insert_own_pending
  on public.academy_enrollment_requests for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.academy_offerings o
      where o.id = offering_id
        and o.status = 'published'
        and (o.enrollment_opens_at is null or o.enrollment_opens_at <= now())
        and (o.enrollment_closes_at is null or o.enrollment_closes_at >= now())
    )
  );

create policy academy_enrollment_requests_admin_update
  on public.academy_enrollment_requests for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    and reviewed_by = (select auth.uid())
    and reviewed_at is not null
  );

-- No DELETE or TRUNCATE grants. Offerings are archived; requests are retained.
commit;

-- REVIEW NOTES:
-- 1. Confirm the current database's default privileges and API exposure settings.
-- 2. Validate policy expressions and column-level grants in isolated staging.
-- 3. Add pgTAP allow/deny tests before converting this draft to a migration.
-- 4. This draft does not create payment, content-access, tutor-assignment or session tables.
-- 5. `accepted` is a seat decision only; it is not proof of payment or entitlement.