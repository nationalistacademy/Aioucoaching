-- ============================================================================
-- College Management System (CMS) — Part F step 3: academic structure
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Builds on 20261129120000_foundation.sql and 20261129130000_identity_and_access.sql
-- and creates:
--   1. public.academic_sessions   — one active session at most
--   2. public.classes             — programme levels
--   3. public.sections            — a class split into teaching groups
--   4. public.subjects            — subject catalogue
--   5. public.class_subjects      — which subject is taught to which section,
--                                   in which session, by which teacher
--   6. public.timetable_slots     — day/period placement of a class_subject
--   7. public.enrollments         — a student's session-scoped class, section
--                                   and roll number
--   8. public.student_profiles / public.staff_profiles — role profiles that
--      step 2 had to defer until sessions, classes and sections existed
--   9. private.teaches_subject(), teaches_student(), can_view_person()
--  10. guard triggers: section-belongs-to-class, teacher holds the teacher
--      role, a teacher is not booked twice in the same day/period, the
--      enrollment trigger that maintains student_profiles.current_*
--  11. RLS policies and grants for every new table (step 7 of Part F is the
--      full policy matrix; this file ships the policies for these nine tables)
--
-- Behaviour change carried by this migration: public.people SELECT now uses
-- private.can_view_person(id), so a teacher can read the students they teach
-- instead of only their own row. Until step 3 that scope was deliberately
-- narrow because the helper had no enrollments to read.
--
-- Safe to re-run: tables use `if not exists`, functions `create or replace`,
-- indexes `if not exists`, policies and triggers are dropped and recreated.
-- Nothing here drops or truncates data.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. academic_sessions
-- ---------------------------------------------------------------------------
-- Rolls, fees, marks and timetables are all session-scoped. At most one
-- session may be `active`, which the partial unique index enforces.

create table if not exists public.academic_sessions (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  starts_on   date not null,
  ends_on     date not null,
  status      text not null default 'planned',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint academic_sessions_name_key unique (name),
  constraint academic_sessions_name_check check (
    length(btrim(name)) between 4 and 40
  ),
  constraint academic_sessions_dates_check check (ends_on > starts_on),
  constraint academic_sessions_status_check check (
    status in ('planned', 'active', 'closed')
  )
);

comment on table public.academic_sessions is
  'Academic year/session. At most one row may have status = active.';

create unique index if not exists academic_sessions_one_active_key
  on public.academic_sessions (status) where status = 'active';

-- ---------------------------------------------------------------------------
-- 2. classes
-- ---------------------------------------------------------------------------

create table if not exists public.classes (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  level           text not null,
  programme_code  text,
  sort_order      smallint not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint classes_name_key unique (name),
  constraint classes_name_check check (length(btrim(name)) between 2 and 80),
  constraint classes_level_check check (
    level in ('matric', 'intermediate', 'adp', 'bs', 'other')
  ),
  constraint classes_programme_code_check check (
    programme_code is null or length(btrim(programme_code)) between 2 and 20
  )
);

comment on table public.classes is
  'A programme class, e.g. FSc Pre-Medical Part 1. Sections belong to a class.';

create index if not exists classes_level_active_idx
  on public.classes (level, is_active);

-- ---------------------------------------------------------------------------
-- 3. sections
-- ---------------------------------------------------------------------------

create table if not exists public.sections (
  id                       uuid primary key default gen_random_uuid(),
  class_id                 uuid not null references public.classes (id) on delete restrict,
  name                     text not null,
  capacity                 smallint,
  class_teacher_person_id  uuid references public.people (id) on delete set null,
  is_active                boolean not null default true,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint sections_class_name_key unique (class_id, name),
  constraint sections_name_check check (length(btrim(name)) between 1 and 20),
  constraint sections_capacity_check check (capacity is null or capacity between 1 and 200)
);

comment on table public.sections is
  'A teaching group inside a class, e.g. class FSc Pre-Medical Part 1, section A.';

create index if not exists sections_class_idx on public.sections (class_id);
create index if not exists sections_class_teacher_idx
  on public.sections (class_teacher_person_id) where class_teacher_person_id is not null;

-- ---------------------------------------------------------------------------
-- 4. subjects
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  name        text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint subjects_code_key unique (code),
  constraint subjects_name_key unique (name),
  constraint subjects_code_check check (
    code = upper(btrim(code)) and length(code) between 2 and 20
  ),
  constraint subjects_name_check check (length(btrim(name)) between 2 and 80)
);

comment on table public.subjects is
  'Subject catalogue. A subject is offered to a section through class_subjects.';

-- ---------------------------------------------------------------------------
-- 5. class_subjects
-- ---------------------------------------------------------------------------
-- The natural scope for teacher permissions: "who teaches this subject to this
-- section in this session". Without it, RLS would have to infer a teacher's
-- classes from free text, which is neither safe nor indexable.

create table if not exists public.class_subjects (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references public.academic_sessions (id) on delete restrict,
  class_id           uuid not null references public.classes (id) on delete restrict,
  section_id         uuid not null references public.sections (id) on delete restrict,
  subject_id         uuid not null references public.subjects (id) on delete restrict,
  teacher_person_id  uuid references public.people (id) on delete set null,
  weekly_periods     smallint not null default 0,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint class_subjects_scope_key unique (session_id, class_id, section_id, subject_id),
  constraint class_subjects_weekly_periods_check check (weekly_periods between 0 and 40)
);

comment on table public.class_subjects is
  'A subject taught to one section in one session by one teacher. Teacher RLS scope.';

create index if not exists class_subjects_teacher_idx
  on public.class_subjects (teacher_person_id, session_id);
create index if not exists class_subjects_section_idx
  on public.class_subjects (section_id, session_id);
create index if not exists class_subjects_subject_idx
  on public.class_subjects (subject_id);

-- ---------------------------------------------------------------------------
-- 6. timetable_slots
-- ---------------------------------------------------------------------------
-- A stable slot identity for per-period attendance, marks and assignments:
-- unique (class_subject, day, period) and unique (class_subject, day, start).

create table if not exists public.timetable_slots (
  id                uuid primary key default gen_random_uuid(),
  class_subject_id  uuid not null references public.class_subjects (id) on delete cascade,
  day_of_week       smallint not null,
  period_no         smallint not null,
  starts_at         time not null,
  ends_at           time not null,
  room              text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint timetable_slots_subject_day_period_key
    unique (class_subject_id, day_of_week, period_no),
  constraint timetable_slots_subject_day_start_key
    unique (class_subject_id, day_of_week, starts_at),
  constraint timetable_slots_day_check check (day_of_week between 1 and 7),
  constraint timetable_slots_period_check check (period_no between 1 and 12),
  constraint timetable_slots_time_check check (ends_at > starts_at),
  constraint timetable_slots_room_check check (room is null or length(btrim(room)) between 1 and 40)
);

comment on table public.timetable_slots is
  'Day/period placement of a class_subject. 1 = Monday. Per-period attendance keys on this.';

create index if not exists timetable_slots_subject_day_idx
  on public.timetable_slots (class_subject_id, day_of_week);

-- ---------------------------------------------------------------------------
-- 7. enrollments
-- ---------------------------------------------------------------------------
-- Roll numbers are session-scoped, so they live here and not on
-- student_profiles: a new session can reuse roll 01 in the same class.

create table if not exists public.enrollments (
  id                 uuid primary key default gen_random_uuid(),
  student_person_id  uuid not null references public.people (id) on delete restrict,
  session_id         uuid not null references public.academic_sessions (id) on delete restrict,
  class_id           uuid not null references public.classes (id) on delete restrict,
  section_id         uuid not null references public.sections (id) on delete restrict,
  roll_no            text,
  enrolled_on        date not null default current_date,
  status             text not null default 'active',
  ended_on           date,
  created_by         uuid not null references public.people (id) on delete restrict,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint enrollments_student_session_key unique (student_person_id, session_id),
  constraint enrollments_roll_no_check check (
    roll_no is null or roll_no ~ '^[A-Za-z0-9/-]{1,12}$'
  ),
  constraint enrollments_status_check check (
    status in ('active', 'promoted', 'repeated', 'left', 'graduated')
  ),
  constraint enrollments_ended_on_check check (
    ended_on is null or ended_on >= enrolled_on
  ),
  constraint enrollments_ended_on_required_check check (
    status = 'active' or ended_on is not null
  )
);

comment on table public.enrollments is
  'A student in a session/class/section with a session-scoped roll number. One row per student per session.';
comment on column public.enrollments.roll_no is
  'Unique per session/class/section while not null. Never reused inside the same session and section.';

create index if not exists enrollments_scope_idx
  on public.enrollments (session_id, class_id, section_id, status);
create index if not exists enrollments_student_status_idx
  on public.enrollments (student_person_id, status);
create unique index if not exists enrollments_roll_no_key
  on public.enrollments (session_id, class_id, section_id, roll_no)
  where roll_no is not null;

-- ---------------------------------------------------------------------------
-- 8. student_profiles / staff_profiles (deferred from step 2)
-- ---------------------------------------------------------------------------

create table if not exists public.student_profiles (
  person_id            uuid primary key references public.people (id) on delete restrict,
  admission_no         text not null,
  admitted_session_id  uuid not null references public.academic_sessions (id) on delete restrict,
  current_class_id     uuid references public.classes (id) on delete set null,
  current_section_id   uuid references public.sections (id) on delete set null,
  blood_group          text,
  emergency_contact    text,
  status               text not null default 'active',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint student_profiles_admission_no_key unique (admission_no),
  constraint student_profiles_admission_no_check check (
    admission_no ~ '^[A-Z0-9/-]{4,30}$'
  ),
  constraint student_profiles_blood_group_check check (
    blood_group is null or blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
  ),
  constraint student_profiles_emergency_contact_check check (
    emergency_contact is null or emergency_contact ~ '^\+?[0-9 -]{7,20}$'
  ),
  constraint student_profiles_status_check check (
    status in ('active', 'left', 'graduated', 'suspended')
  )
);

comment on table public.student_profiles is
  'Student role profile. Roll numbers are session-scoped and live on enrollments, not here.';
comment on column public.student_profiles.current_class_id is
  'Mirror of the active enrollment, written by the enrollments trigger so it cannot drift.';

create index if not exists student_profiles_section_idx
  on public.student_profiles (current_section_id);
create index if not exists student_profiles_status_idx
  on public.student_profiles (status);
create index if not exists student_profiles_session_idx
  on public.student_profiles (admitted_session_id);

create table if not exists public.staff_profiles (
  person_id        uuid primary key references public.people (id) on delete restrict,
  employee_no      text not null,
  designation      text not null,
  department       text,
  employment_type  text not null default 'permanent',
  joined_on        date not null,
  qualification    text,
  status           text not null default 'active',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint staff_profiles_employee_no_key unique (employee_no),
  constraint staff_profiles_employee_no_check check (
    employee_no ~ '^[A-Z0-9/-]{2,30}$'
  ),
  constraint staff_profiles_designation_check check (
    length(btrim(designation)) between 2 and 60
  ),
  constraint staff_profiles_employment_type_check check (
    employment_type in ('permanent', 'contract', 'visiting', 'part_time')
  ),
  constraint staff_profiles_status_check check (
    status in ('active', 'on_leave', 'resigned', 'terminated')
  )
);

comment on table public.staff_profiles is
  'Staff role profile: employee number, designation, department, employment type.';

create index if not exists staff_profiles_department_idx
  on public.staff_profiles (department) where department is not null;

-- ---------------------------------------------------------------------------
-- 9. RLS helper functions added in this step
-- ---------------------------------------------------------------------------
-- Same shape as step 2: security definer, stable, empty search_path, fully
-- qualified names, EXECUTE for `authenticated` only. Running as the table
-- owner also keeps the policy subqueries cheap and free of RLS recursion.

create or replace function private.teaches_subject(p_class_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.class_subjects cs
    where cs.id = p_class_subject_id
      and cs.teacher_person_id = (select private.current_person_id())
  )
$fn$;

comment on function private.teaches_subject(uuid) is
  'True when the current person is the assigned teacher of this class_subject.';

create or replace function private.teaches_student(p_student_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.enrollments e
    join public.class_subjects cs
      on cs.session_id = e.session_id
     and cs.section_id = e.section_id
    where e.student_person_id = p_student_person_id
      and e.status = 'active'
      and cs.teacher_person_id = (select private.current_person_id())
  )
$fn$;

comment on function private.teaches_student(uuid) is
  'True when this student has an active enrollment in a section the current person teaches.';

create or replace function private.can_view_person(p_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select
    p_person_id is not null
    and (
      p_person_id = (select private.current_person_id())
      or (select private.parent_of(p_person_id))
      or (select private.teaches_student(p_person_id))
      or (select private.is_any_role(
        array['admin', 'principal', 'vice_principal', 'accountant', 'receptionist']::text[]
      ))
    )
$fn$;

comment on function private.can_view_person(uuid) is
  'Self; verified parent; teachers only for students they teach; admin/principal/accountant/receptionist broadly.';

revoke all on function private.teaches_subject(uuid) from public, anon;
revoke all on function private.teaches_student(uuid) from public, anon;
revoke all on function private.can_view_person(uuid) from public, anon;

grant execute on function private.teaches_subject(uuid) to authenticated;
grant execute on function private.teaches_student(uuid) to authenticated;
grant execute on function private.can_view_person(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Guard triggers
-- ---------------------------------------------------------------------------

-- section_id must belong to class_id. Attached to tables that carry both.
create or replace function private.fn_check_section_belongs_to_class()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if not exists (
    select 1 from public.sections s
    where s.id = new.section_id and s.class_id = new.class_id
  ) then
    raise exception 'section % does not belong to class %', new.section_id, new.class_id
      using errcode = '23514';
  end if;
  return new;
end;
$fn$;

-- Only a person holding an active teacher role may be assigned to a
-- class_subject. Coordinator/principal teaching assignments still need the
-- teacher role, which is granted separately.
create or replace function private.fn_check_class_subject_teacher()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.teacher_person_id is null then
    return new;
  end if;

  if not exists (
    select 1 from public.person_roles r
    where r.person_id = new.teacher_person_id
      and r.role = 'teacher'
      and r.revoked_at is null
  ) then
    raise exception 'person % has no active teacher role', new.teacher_person_id
      using errcode = '23514';
  end if;

  return new;
end;
$fn$;

-- Invariant 13: a teacher is not booked twice in the same session, day and
-- period. Compared across every section the teacher is assigned to.
create or replace function private.fn_check_timetable_teacher_conflict()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_session_id uuid;
  v_teacher_id uuid;
begin
  select cs.session_id, cs.teacher_person_id
    into v_session_id, v_teacher_id
  from public.class_subjects cs
  where cs.id = new.class_subject_id;

  if not new.is_active or v_teacher_id is null then
    return new;
  end if;

  if exists (
    select 1
    from public.timetable_slots t
    join public.class_subjects cs on cs.id = t.class_subject_id
    where t.id <> new.id
      and t.is_active
      and t.day_of_week = new.day_of_week
      and t.period_no = new.period_no
      and cs.session_id = v_session_id
      and cs.teacher_person_id = v_teacher_id
  ) then
    raise exception 'teacher % is already booked for period % on day %',
      v_teacher_id, new.period_no, new.day_of_week
      using errcode = '23505';
  end if;

  return new;
end;
$fn$;

-- A student's current class/section must agree with each other.
create or replace function private.fn_check_student_profile_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.current_class_id is not null and new.current_section_id is not null then
    if not exists (
      select 1 from public.sections s
      where s.id = new.current_section_id and s.class_id = new.current_class_id
    ) then
      raise exception 'current_section_id % does not belong to current_class_id %',
        new.current_section_id, new.current_class_id
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$fn$;

-- The enrollment row is the writer of record for the profile mirror. Only the
-- active session drives student_profiles.current_*, and only for enrollments
-- that are themselves active.
create or replace function private.fn_sync_student_profile_class()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_session_is_active boolean;
begin
  select s.status = 'active' into v_session_is_active
  from public.academic_sessions s
  where s.id = new.session_id;

  if v_session_is_active is not true then
    return new;
  end if;

  if new.status = 'active' and new.ended_on is null then
    update public.student_profiles sp
       set current_class_id = new.class_id,
           current_section_id = new.section_id
     where sp.person_id = new.student_person_id
       and (sp.current_class_id is distinct from new.class_id
            or sp.current_section_id is distinct from new.section_id);
  elsif coalesce(current_setting('cms.enrollment_sync', true), '') <> '1' then
    update public.student_profiles sp
       set current_class_id = null,
           current_section_id = null
     where sp.person_id = new.student_person_id
       and sp.current_class_id = new.class_id
       and sp.current_section_id = new.section_id;
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_check_section_belongs_to_class() from public, anon, authenticated;
revoke all on function private.fn_check_class_subject_teacher() from public, anon, authenticated;
revoke all on function private.fn_check_timetable_teacher_conflict() from public, anon, authenticated;
revoke all on function private.fn_check_student_profile_scope() from public, anon, authenticated;
revoke all on function private.fn_sync_student_profile_class() from public, anon, authenticated;

drop trigger if exists academic_sessions_set_updated_at on public.academic_sessions;
create trigger academic_sessions_set_updated_at
  before update on public.academic_sessions
  for each row execute function private.set_updated_at();

drop trigger if exists classes_set_updated_at on public.classes;
create trigger classes_set_updated_at
  before update on public.classes
  for each row execute function private.set_updated_at();

drop trigger if exists sections_set_updated_at on public.sections;
create trigger sections_set_updated_at
  before update on public.sections
  for each row execute function private.set_updated_at();

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function private.set_updated_at();

drop trigger if exists class_subjects_set_updated_at on public.class_subjects;
create trigger class_subjects_set_updated_at
  before update on public.class_subjects
  for each row execute function private.set_updated_at();

drop trigger if exists class_subjects_check_section on public.class_subjects;
create trigger class_subjects_check_section
  before insert or update on public.class_subjects
  for each row execute function private.fn_check_section_belongs_to_class();

drop trigger if exists class_subjects_check_teacher on public.class_subjects;
create trigger class_subjects_check_teacher
  before insert or update on public.class_subjects
  for each row execute function private.fn_check_class_subject_teacher();

drop trigger if exists timetable_slots_set_updated_at on public.timetable_slots;
create trigger timetable_slots_set_updated_at
  before update on public.timetable_slots
  for each row execute function private.set_updated_at();

drop trigger if exists timetable_slots_check_teacher_conflict on public.timetable_slots;
create trigger timetable_slots_check_teacher_conflict
  before insert or update on public.timetable_slots
  for each row execute function private.fn_check_timetable_teacher_conflict();

drop trigger if exists enrollments_set_updated_at on public.enrollments;
create trigger enrollments_set_updated_at
  before update on public.enrollments
  for each row execute function private.set_updated_at();

drop trigger if exists enrollments_check_section on public.enrollments;
create trigger enrollments_check_section
  before insert or update on public.enrollments
  for each row execute function private.fn_check_section_belongs_to_class();

drop trigger if exists enrollments_sync_profile_class on public.enrollments;
create trigger enrollments_sync_profile_class
  after insert or update of status, class_id, section_id, ended_on on public.enrollments
  for each row execute function private.fn_sync_student_profile_class();

drop trigger if exists enrollments_audit on public.enrollments;
create trigger enrollments_audit
  after insert or update or delete on public.enrollments
  for each row execute function private.fn_audit_row();

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
  before update on public.student_profiles
  for each row execute function private.set_updated_at();

drop trigger if exists student_profiles_check_scope on public.student_profiles;
create trigger student_profiles_check_scope
  before insert or update on public.student_profiles
  for each row execute function private.fn_check_student_profile_scope();

drop trigger if exists student_profiles_audit on public.student_profiles;
create trigger student_profiles_audit
  after insert or update or delete on public.student_profiles
  for each row execute function private.fn_audit_row();

drop trigger if exists staff_profiles_set_updated_at on public.staff_profiles;
create trigger staff_profiles_set_updated_at
  before update on public.staff_profiles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- 11. Row level security and grants
-- ---------------------------------------------------------------------------
-- Supabase grants ALL on new public tables to anon/authenticated by default.
-- Take it back first, then grant only what a policy also allows.

alter table public.academic_sessions enable row level security;
alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.subjects enable row level security;
alter table public.class_subjects enable row level security;
alter table public.timetable_slots enable row level security;
alter table public.enrollments enable row level security;
alter table public.student_profiles enable row level security;
alter table public.staff_profiles enable row level security;

revoke all on table public.academic_sessions from anon, authenticated;
revoke all on table public.classes from anon, authenticated;
revoke all on table public.sections from anon, authenticated;
revoke all on table public.subjects from anon, authenticated;
revoke all on table public.class_subjects from anon, authenticated;
revoke all on table public.timetable_slots from anon, authenticated;
revoke all on table public.enrollments from anon, authenticated;
revoke all on table public.student_profiles from anon, authenticated;
revoke all on table public.staff_profiles from anon, authenticated;

grant select, insert, update on table public.academic_sessions to authenticated;
grant select, insert, update on table public.classes to authenticated;
grant select, insert, update on table public.sections to authenticated;
grant select, insert, update on table public.subjects to authenticated;
grant select, insert, update on table public.class_subjects to authenticated;
grant select, insert, update on table public.timetable_slots to authenticated;
grant select, insert, update on table public.enrollments to authenticated;
grant select, insert, update on table public.student_profiles to authenticated;
grant select, insert, update on table public.staff_profiles to authenticated;
-- No DELETE anywhere: reference data is deactivated, never removed.

-- Reference data: any signed-in person with a linked people row may read;
-- admin/principal write.
drop policy if exists academic_sessions_select on public.academic_sessions;
create policy academic_sessions_select on public.academic_sessions
  for select to authenticated
  using ((select private.current_person_id()) is not null);

drop policy if exists academic_sessions_insert on public.academic_sessions;
create policy academic_sessions_insert on public.academic_sessions
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists academic_sessions_update on public.academic_sessions;
create policy academic_sessions_update on public.academic_sessions
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes
  for select to authenticated
  using ((select private.current_person_id()) is not null);

drop policy if exists classes_insert on public.classes;
create policy classes_insert on public.classes
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists classes_update on public.classes;
create policy classes_update on public.classes
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists sections_select on public.sections;
create policy sections_select on public.sections
  for select to authenticated
  using ((select private.current_person_id()) is not null);

drop policy if exists sections_insert on public.sections;
create policy sections_insert on public.sections
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists sections_update on public.sections;
create policy sections_update on public.sections
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists subjects_select on public.subjects;
create policy subjects_select on public.subjects
  for select to authenticated
  using ((select private.current_person_id()) is not null);

drop policy if exists subjects_insert on public.subjects;
create policy subjects_insert on public.subjects
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists subjects_update on public.subjects;
create policy subjects_update on public.subjects
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

-- class_subjects: readable by any signed-in person (the timetable policies
-- scope what a student or parent actually sees); admin/principal write.
drop policy if exists class_subjects_select on public.class_subjects;
create policy class_subjects_select on public.class_subjects
  for select to authenticated
  using ((select private.current_person_id()) is not null);

drop policy if exists class_subjects_insert on public.class_subjects;
create policy class_subjects_insert on public.class_subjects
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists class_subjects_update on public.class_subjects;
create policy class_subjects_update on public.class_subjects
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

-- timetable_slots: admin/principal see everything; a teacher sees their own
-- class_subjects; a student sees their enrolled section's slots; a parent sees
-- their verified children's section slots.
drop policy if exists timetable_slots_select on public.timetable_slots;
create policy timetable_slots_select on public.timetable_slots
  for select to authenticated
  using (
    (select private.is_admin_or_principal())
    or exists (
      select 1
      from public.class_subjects cs
      where cs.id = timetable_slots.class_subject_id
        and (
          cs.teacher_person_id = (select private.current_person_id())
          or exists (
            select 1
            from public.enrollments e
            where e.status = 'active'
              and e.session_id = cs.session_id
              and e.section_id = cs.section_id
              and (
                e.student_person_id = (select private.current_person_id())
                or (select private.parent_of(e.student_person_id))
              )
          )
        )
    )
  );

drop policy if exists timetable_slots_insert on public.timetable_slots;
create policy timetable_slots_insert on public.timetable_slots
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists timetable_slots_update on public.timetable_slots;
create policy timetable_slots_update on public.timetable_slots
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

-- enrollments: self, verified parent, the teacher of that student, or
-- admin/principal. Accountants read billing through a restricted view, not here.
drop policy if exists enrollments_select on public.enrollments;
create policy enrollments_select on public.enrollments
  for select to authenticated
  using (
    student_person_id = (select private.current_person_id())
    or (select private.parent_of(student_person_id))
    or (select private.teaches_student(student_person_id))
    or (select private.is_admin_or_principal())
  );

drop policy if exists enrollments_insert on public.enrollments;
create policy enrollments_insert on public.enrollments
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

drop policy if exists enrollments_update on public.enrollments;
create policy enrollments_update on public.enrollments
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'receptionist', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'receptionist', 'principal']::text[])));

-- student_profiles: same read scope as the person and their enrollments.
drop policy if exists student_profiles_select on public.student_profiles;
create policy student_profiles_select on public.student_profiles
  for select to authenticated
  using ((select private.can_view_person(person_id)));

drop policy if exists student_profiles_insert on public.student_profiles;
create policy student_profiles_insert on public.student_profiles
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

drop policy if exists student_profiles_update on public.student_profiles;
create policy student_profiles_update on public.student_profiles
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'receptionist']::text[])))
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

-- staff_profiles: self or admin/principal; only admin writes.
drop policy if exists staff_profiles_select on public.staff_profiles;
create policy staff_profiles_select on public.staff_profiles
  for select to authenticated
  using (
    person_id = (select private.current_person_id())
    or (select private.is_admin_or_principal())
  );

drop policy if exists staff_profiles_insert on public.staff_profiles;
create policy staff_profiles_insert on public.staff_profiles
  for insert to authenticated
  with check ((select private.has_role('admin')));

drop policy if exists staff_profiles_update on public.staff_profiles;
create policy staff_profiles_update on public.staff_profiles
  for update to authenticated
  using ((select private.has_role('admin')))
  with check ((select private.has_role('admin')));

-- ---------------------------------------------------------------------------
-- 12. people SELECT now uses can_view_person()
-- ---------------------------------------------------------------------------
-- Step 2's policy was deliberately narrow because no enrollment existed to
-- scope a teacher. It is replaced, not added to, so a teacher gains exactly
-- the students they teach and nothing else.

drop policy if exists people_select on public.people;
create policy people_select on public.people
  for select to authenticated
  using ((select private.can_view_person(id)));

commit;
