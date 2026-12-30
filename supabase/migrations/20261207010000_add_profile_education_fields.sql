-- LMS academic profile: institution, board, level and assessment pattern.
--
-- Written for the canonical LMS project (ktmeipbspavgvgecqzwg). NOT applied by
-- the agent that authored it: apply it only when the owner asks for this step.
-- Reads the column-scoped UPDATE grant installed by
-- 20261207000000_profiles_owner_update_rls.sql and adds the new columns to it,
-- so a student can still save only their own editable profile fields.
--
-- The AIOU assessment rule stored here (matric to 14 years = assignments +
-- exams; BBA and above = workshop + quiz + exam) is the owner-stated rule and
-- still needs verification against the current AIOU prospectus. This table
-- stores the student's confirmed choice; it is not an official AIOU record.

begin;

alter table public.profiles
  add column if not exists institution_type   text,
  add column if not exists institution_name   text,
  add column if not exists board_name         text,
  add column if not exists city               text,
  add column if not exists education_level    text,
  add column if not exists assessment_pattern text,
  add column if not exists semester_label     text,
  add column if not exists tutor_name         text,
  add column if not exists aiou_portal_url    text,
  add column if not exists onboarding_completed_at timestamptz;

alter table public.profiles drop constraint if exists profiles_institution_type_check;
alter table public.profiles
  add constraint profiles_institution_type_check
  check (institution_type is null or institution_type in ('aiou', 'school', 'college', 'university'));

alter table public.profiles drop constraint if exists profiles_assessment_pattern_check;
alter table public.profiles
  add constraint profiles_assessment_pattern_check
  check (
    assessment_pattern is null
    or assessment_pattern in ('assignments-exams', 'workshop-quiz-exam', 'semester-exams')
  );

-- A student-supplied portal link is rendered as a link, so only web URLs are
-- accepted at the database boundary too.
alter table public.profiles drop constraint if exists profiles_aiou_portal_url_check;
alter table public.profiles
  add constraint profiles_aiou_portal_url_check
  check (aiou_portal_url is null or aiou_portal_url ~* '^https?://[^[:space:]]+$');

grant update (
  institution_type, institution_name, board_name, city, education_level,
  assessment_pattern, semester_label, tutor_name, aiou_portal_url,
  onboarding_completed_at
) on table public.profiles to authenticated;

comment on column public.profiles.institution_type is 'Student-confirmed institution type: aiou, school, college or university.';
comment on column public.profiles.institution_name is 'Student-confirmed institution name (free text; directory entries are only suggestions).';
comment on column public.profiles.board_name is 'Examination board or affiliation for school/college/AIOU students; null for universities.';
comment on column public.profiles.education_level is 'Level id from lms/education-data.js (for example matric, bachelor-16, bba, ms-mphil).';
comment on column public.profiles.assessment_pattern is 'assignments-exams, workshop-quiz-exam or semester-exams; derived from the confirmed level.';
comment on column public.profiles.aiou_portal_url is 'Optional student-supplied AIOU portal profile link; not scraped or auto-filled.';
comment on column public.profiles.onboarding_completed_at is 'When the student last confirmed their academic profile in the LMS wizard.';

commit;
