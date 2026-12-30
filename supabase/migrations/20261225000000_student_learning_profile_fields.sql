-- Phase 1 milestone 2: learner education-pathway profile fields.
-- Source-controlled proposal only. Do NOT apply until ktmeipbspavgvgecqzwg
-- is accessible and its schema/RLS has been verified.
-- Requires the existing public.profiles table and its self-only UPDATE policy.
begin;
alter table public.profiles
  add column if not exists education_level text,
  add column if not exists institution_type text,
  add column if not exists institution_name text,
  add column if not exists academic_session text,
  add column if not exists subjects text[] not null default '{}';
alter table public.profiles
  drop constraint if exists profiles_education_level_check,
  add constraint profiles_education_level_check check (
    education_level is null or education_level = any (array[
      'matric','intermediate','undergraduate','graduate','postgraduate','mphil','other'
    ])
  ),
  drop constraint if exists profiles_institution_type_check,
  add constraint profiles_institution_type_check check (
    institution_type is null or institution_type = any (array[
      'board','university','open_learning','other'
    ])
  );
comment on column public.profiles.education_level is
  'Learner-selected level; not an official qualification verification.';
comment on column public.profiles.institution_type is
  'Learner-selected category; does not imply institutional affiliation.';
comment on column public.profiles.institution_name is
  'Learner-entered institution name; unverified unless separately reviewed.';
comment on column public.profiles.academic_session is
  'Learner-entered academic session label.';
comment on column public.profiles.subjects is
  'Learner-selected subjects; not an official enrolment record.';
-- Do not grant writes to role, student_id, grades, enrolments or privileged fields.
grant update (education_level,institution_type,institution_name,academic_session,subjects)
  on table public.profiles to authenticated;
commit;
