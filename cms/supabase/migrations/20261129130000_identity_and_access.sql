-- ============================================================================
-- College Management System (CMS) — Part F step 2: identity and access
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Builds on 20261129120000_foundation.sql and creates:
--   1. public.people            — identity spine (student/staff/parent/other)
--   2. public.profiles          — Supabase Auth user -> person link
--   3. public.person_roles      — many-to-many role grants, revocable
--   4. public.parent_student_links — verified parent/guardian access
--   5. private helpers used by RLS: current_person_id, has_role, is_any_role,
--      is_staff, is_admin_or_principal, parent_of, grant_role
--   6. public.audit_log.actor_person_id FK
--   7. private.fn_audit_row() + triggers on person_roles and parent_student_links
--   8. the admin read policy on audit_log (step 1 deliberately denied all reads)
--
-- Deferred on purpose:
--   * student_profiles / staff_profiles (need academic_sessions, classes, sections)
--   * private.can_view_person(), teaches_subject(), teaches_student() — they need
--     enrollments, so a teacher currently sees only themself in public.people.
--
-- Safe to re-run: tables use `if not exists`, functions `create or replace`,
-- indexes `if not exists`, policies and triggers are dropped and recreated, and
-- foreign keys are added only when absent. Nothing here drops or truncates data.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Local-only stand-ins for the Supabase `auth` schema
-- ---------------------------------------------------------------------------
-- On Supabase both objects already exist and these blocks do nothing. They make
-- the file runnable on a plain PostgreSQL used for review, where auth.uid()
-- reads the JWT subject from `request.jwt.claim.sub`.

do $do$
begin
  if to_regclass('auth.users') is null then
    create schema if not exists auth;
    create table auth.users (id uuid primary key);
  end if;
end;
$do$;

do $do$
declare
  v_body text := $inner$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$inner$;
begin
  if to_regprocedure('auth.uid()') is null then
    execute format('create function auth.uid() returns uuid language sql stable as %L', v_body);
  end if;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 1. people — the identity spine
-- ---------------------------------------------------------------------------
-- One row per human: students, staff, parents and guardians all point here, so
-- ID cards, attendance, marks and money can share a single person identifier.
-- CNIC numbers, CNIC images, biometrics and medical notes are deliberately
-- absent; if a national ID is ever required it belongs in a separate,
-- admin-only table, never in this repository.

create table if not exists public.people (
  id              uuid primary key default gen_random_uuid(),
  person_type     text not null,
  profile_id      uuid,
  full_name       text not null,
  father_name     text,
  gender          text,
  date_of_birth   date,
  phone           text,
  email           text,
  postal_address  text,
  photo_path      text,
  status          text not null default 'active',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint people_person_type_check check (
    person_type in ('student', 'staff', 'parent', 'guardian', 'other')
  ),
  constraint people_full_name_check check (
    length(btrim(full_name)) between 2 and 120
  ),
  constraint people_father_name_check check (
    father_name is null or length(btrim(father_name)) between 2 and 120
  ),
  constraint people_gender_check check (
    gender is null or gender in ('male', 'female', 'other')
  ),
  constraint people_phone_check check (
    phone is null or phone ~ '^\+?[0-9 -]{7,20}$'
  ),
  constraint people_email_check check (
    email is null or position('@' in email) > 1
  ),
  constraint people_postal_address_check check (
    postal_address is null or length(postal_address) <= 500
  ),
  constraint people_status_check check (
    status in ('active', 'inactive', 'suspended', 'left', 'graduated', 'deceased')
  )
);

comment on table public.people is
  'Identity spine for every human in the college: students, staff, parents and guardians.';
comment on column public.people.profile_id is
  'Mutually exclusive mirror of profiles.person_id; both columns are kept in sync by staff workflows.';
comment on column public.people.date_of_birth is
  'Optional. Plausibility is checked by private.fn_check_people_dob(), not a CHECK, because current_date is not immutable.';

create index if not exists people_status_idx on public.people (status);
create index if not exists people_type_status_idx on public.people (person_type, status);
create index if not exists people_phone_idx on public.people (phone);
create index if not exists people_full_name_trgm_idx
  on public.people using gin (lower(full_name) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- 2. profiles — one row per Supabase Auth user
-- ---------------------------------------------------------------------------
-- The auth link only. A profile may exist before its person is attached
-- (person_id null), which is how an invited user signs in to an empty shell.

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  person_id     uuid,
  status        text not null default 'active',
  last_seen_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint profiles_email_check check (position('@' in email) > 1),
  constraint profiles_status_check check (status in ('active', 'disabled'))
);

comment on table public.profiles is
  'Supabase Auth user to person link. Clients read their own row; writes go through staff workflows only.';

create unique index if not exists profiles_person_id_key on public.profiles (person_id);
create unique index if not exists people_profile_id_key on public.people (profile_id);
create index if not exists profiles_email_lower_idx on public.profiles (lower(email));

-- Circular references: add the two foreign keys after both tables exist.
do $do$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_person_id_fkey' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_person_id_fkey
      foreign key (person_id) references public.people (id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'people_profile_id_fkey' and conrelid = 'public.people'::regclass
  ) then
    alter table public.people
      add constraint people_profile_id_fkey
      foreign key (profile_id) references public.profiles (id) on delete set null;
  end if;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 3. person_roles — institutional and scoped role grants
-- ---------------------------------------------------------------------------
-- A person can be a teacher and a parent at the same time, which a single
-- person_type column cannot express. Grants are revoked, never deleted, so past
-- access decisions stay auditable.

create table if not exists public.person_roles (
  id             uuid primary key default gen_random_uuid(),
  person_id      uuid not null references public.people (id) on delete cascade,
  role           text not null,
  scope_type     text,
  scope_id       uuid,
  granted_by     uuid not null references public.people (id),
  granted_at     timestamptz not null default now(),
  revoked_at     timestamptz,
  revoke_reason  text,
  constraint person_roles_role_check check (
    role in (
      'admin', 'principal', 'vice_principal', 'coordinator', 'teacher',
      'accountant', 'receptionist', 'security', 'parent', 'student'
    )
  ),
  constraint person_roles_scope_type_check check (
    scope_type is null or scope_type in ('institution', 'class', 'section', 'subject')
  ),
  constraint person_roles_scope_pair_check check (
    case
      when scope_type is null then scope_id is null
      when scope_type = 'institution' then scope_id is null
      else scope_id is not null
    end
  ),
  constraint person_roles_no_self_grant_check check (granted_by <> person_id),
  constraint person_roles_revoke_check check (
    revoked_at is null
    or (revoke_reason is not null and length(btrim(revoke_reason)) between 3 and 500)
  )
);

comment on table public.person_roles is
  'Revocable role grants. Written only through private.grant_role(); no client INSERT/UPDATE/DELETE.';

create unique index if not exists person_roles_active_key
  on public.person_roles (person_id, role, scope_type, scope_id) nulls not distinct
  where revoked_at is null;
create index if not exists person_roles_person_role_idx
  on public.person_roles (person_id, role) where revoked_at is null;
create index if not exists person_roles_role_scope_idx
  on public.person_roles (role, scope_type, scope_id);

-- ---------------------------------------------------------------------------
-- 4. parent_student_links — verified guardian access
-- ---------------------------------------------------------------------------
-- Pending links grant nothing; only verification_status = 'verified' is read by
-- parent_of(). Links are revoked, never deleted.

create table if not exists public.parent_student_links (
  id                   uuid primary key default gen_random_uuid(),
  parent_person_id     uuid not null references public.people (id),
  student_person_id    uuid not null references public.people (id),
  relationship         text not null,
  is_primary           boolean not null default false,
  verification_status  text not null default 'pending',
  verification_method  text,
  verified_by          uuid references public.people (id),
  verified_at          timestamptz,
  revoked_reason       text,
  created_at           timestamptz not null default now(),
  constraint parent_student_links_distinct_people_check check (
    parent_person_id <> student_person_id
  ),
  constraint parent_student_links_relationship_check check (
    relationship in ('father', 'mother', 'guardian', 'sibling', 'other')
  ),
  constraint parent_student_links_status_check check (
    verification_status in ('pending', 'verified', 'rejected', 'revoked')
  ),
  constraint parent_student_links_method_check check (
    verification_method is null
    or verification_method in ('counter', 'staff', 'document', 'otp_sms')
  ),
  constraint parent_student_links_verified_fields_check check (
    verification_status <> 'verified'
    or (verified_by is not null and verified_at is not null)
  ),
  constraint parent_student_links_revoked_reason_check check (
    verification_status <> 'revoked'
    or (revoked_reason is not null and length(btrim(revoked_reason)) between 3 and 500)
  )
);

comment on table public.parent_student_links is
  'Parent/guardian to student links. Only verified links grant portal access; links are revoked, never deleted.';

create unique index if not exists parent_student_links_pair_key
  on public.parent_student_links (parent_person_id, student_person_id);
create index if not exists parent_student_links_student_idx
  on public.parent_student_links (student_person_id, verification_status);
create unique index if not exists parent_student_links_primary_key
  on public.parent_student_links (student_person_id)
  where is_primary and verification_status = 'verified';
create index if not exists parent_student_links_parent_idx
  on public.parent_student_links (parent_person_id, verification_status);

-- ---------------------------------------------------------------------------
-- 5. audit_log.actor_person_id foreign key (deferred from step 1)
-- ---------------------------------------------------------------------------

do $do$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'audit_log_actor_person_id_fkey'
      and conrelid = 'public.audit_log'::regclass
  ) then
    alter table public.audit_log
      add constraint audit_log_actor_person_id_fkey
      foreign key (actor_person_id) references public.people (id) on delete set null;
  end if;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 6. RLS helper functions
-- ---------------------------------------------------------------------------
-- All are security definer, stable, with an empty search_path and fully
-- qualified names. `authenticated` needs EXECUTE because policy expressions run
-- as the querying user; `anon` never gets it.

create or replace function private.current_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $fn$
  select p.person_id
  from public.profiles p
  where p.id = auth.uid()
    and p.status = 'active'
    and p.person_id is not null
$fn$;

create or replace function private.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.person_roles r
    where r.person_id = (select private.current_person_id())
      and r.role = p_role
      and r.revoked_at is null
      and r.scope_type = 'institution'
      and r.scope_id is null
  )
$fn$;

create or replace function private.is_any_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.person_roles r
    where r.person_id = (select private.current_person_id())
      and r.role = any (p_roles)
      and r.revoked_at is null
      and r.scope_type = 'institution'
      and r.scope_id is null
  )
$fn$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select private.is_any_role(
    array[
      'admin', 'principal', 'vice_principal', 'coordinator',
      'accountant', 'teacher', 'receptionist', 'security'
    ]::text[]
  )
$fn$;

create or replace function private.is_admin_or_principal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select private.is_any_role(array['admin', 'principal', 'vice_principal']::text[])
$fn$;

create or replace function private.parent_of(p_student_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.parent_student_links l
    where l.parent_person_id = (select private.current_person_id())
      and l.student_person_id = p_student_person_id
      and l.verification_status = 'verified'
  )
$fn$;

comment on function private.parent_of(uuid) is
  'True only for a verified link from the current person to this student. Pending links grant nothing.';

-- grant_role: the only write path for person_roles.
create or replace function private.grant_role(
  p_person_id uuid,
  p_role text,
  p_scope_type text default 'institution',
  p_scope_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor uuid := private.current_person_id();
  v_id uuid;
begin
  if v_actor is null or not private.has_role('admin') then
    raise exception 'only an active institution admin can grant roles'
      using errcode = '42501';
  end if;

  if p_person_id = v_actor then
    raise exception 'a person cannot grant a role to themselves'
      using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.people p where p.id = p_person_id and p.status = 'active'
  ) then
    raise exception 'target person % does not exist or is not active', p_person_id
      using errcode = '23503';
  end if;

  insert into public.person_roles (person_id, role, scope_type, scope_id, granted_by)
  values (p_person_id, p_role, p_scope_type, p_scope_id, v_actor)
  returning id into v_id;

  return v_id;
end;
$fn$;

comment on function private.grant_role(uuid, text, text, uuid) is
  'Admin-only role grant. Derives granted_by from auth.uid(), rejects self-grants and inactive targets.';

revoke all on function private.current_person_id() from public, anon;
revoke all on function private.has_role(text) from public, anon;
revoke all on function private.is_any_role(text[]) from public, anon;
revoke all on function private.is_staff() from public, anon;
revoke all on function private.is_admin_or_principal() from public, anon;
revoke all on function private.parent_of(uuid) from public, anon;
revoke all on function private.grant_role(uuid, text, text, uuid) from public, anon;

grant execute on function private.current_person_id() to authenticated;
grant execute on function private.has_role(text) to authenticated;
grant execute on function private.is_any_role(text[]) to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.is_admin_or_principal() to authenticated;
grant execute on function private.parent_of(uuid) to authenticated;
grant execute on function private.grant_role(uuid, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Guard triggers
-- ---------------------------------------------------------------------------

-- people: staff may edit anything; a person may edit only their own contact
-- details. Column-level grants cannot express this because every signed-in user
-- is the single `authenticated` database role.
create or replace function private.fn_guard_people_self_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_editor jsonb;
  v_previous jsonb;
begin
  -- No end user (migration, seeding, service_role, scheduled job): the RLS
  -- policies and the grants are the authority for those paths.
  if private.current_person_id() is null then
    return new;
  end if;

  if private.is_any_role(array['admin', 'principal', 'vice_principal', 'receptionist']::text[]) then
    return new;
  end if;

  if old.id is distinct from private.current_person_id() then
    raise exception 'only admin, principal or receptionist staff can update another person'
      using errcode = '42501';
  end if;

  v_editor := to_jsonb(new) - array['phone', 'email', 'postal_address', 'photo_path', 'updated_at'];
  v_previous := to_jsonb(old) - array['phone', 'email', 'postal_address', 'photo_path', 'updated_at'];

  if v_editor is distinct from v_previous then
    raise exception 'self-service updates may only change phone, email, postal_address and photo_path'
      using errcode = '42501';
  end if;

  return new;
end;
$fn$;

create or replace function private.fn_check_people_dob()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.date_of_birth is not null then
    if new.date_of_birth > current_date then
      raise exception 'date_of_birth cannot be in the future' using errcode = '23514';
    end if;
    if new.date_of_birth < current_date - interval '120 years' then
      raise exception 'date_of_birth is implausibly old' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$fn$;

-- A parent link may only be verified for a person holding an active parent role
-- and a person holding an active student role.
create or replace function private.fn_check_parent_link_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.verification_status = 'verified' then
    if not exists (
      select 1 from public.person_roles r
      where r.person_id = new.parent_person_id
        and r.role = 'parent'
        and r.revoked_at is null
    ) then
      raise exception 'parent % has no active parent role', new.parent_person_id
        using errcode = '23514';
    end if;

    if not exists (
      select 1 from public.person_roles r
      where r.person_id = new.student_person_id
        and r.role = 'student'
        and r.revoked_at is null
    ) then
      raise exception 'student % has no active student role', new.student_person_id
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$fn$;

-- fn_audit_row: the single writer of audit_log. Drops obvious secret columns
-- before storing the snapshot; no password, token, secret or national ID value
-- can reach the audit trail through this function.
create or replace function private.fn_audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_snapshot jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_entity_id uuid;
begin
  v_snapshot := v_snapshot
    - array[
        'password', 'password_hash', 'token', 'secret', 'api_key',
        'qr_token', 'cnic', 'cnic_image_path', 'refresh_token'
      ];

  v_entity_id := nullif(v_snapshot ->> 'id', '')::uuid;

  insert into public.audit_log (actor_person_id, action, entity_type, entity_id, before, after)
  values (
    private.current_person_id(),
    case tg_op when 'INSERT' then 'insert' when 'UPDATE' then 'update' else 'delete' end,
    tg_table_name,
    v_entity_id,
    case when tg_op in ('UPDATE', 'DELETE') then v_snapshot end,
    case when tg_op in ('INSERT', 'UPDATE') then v_snapshot end
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$fn$;

revoke all on function private.fn_guard_people_self_update() from public, anon, authenticated;
revoke all on function private.fn_check_people_dob() from public, anon, authenticated;
revoke all on function private.fn_check_parent_link_roles() from public, anon, authenticated;
revoke all on function private.fn_audit_row() from public, anon, authenticated;

drop trigger if exists people_set_updated_at on public.people;
create trigger people_set_updated_at
  before update on public.people
  for each row execute function private.set_updated_at();

drop trigger if exists people_guard_self_update on public.people;
create trigger people_guard_self_update
  before update on public.people
  for each row execute function private.fn_guard_people_self_update();

drop trigger if exists people_check_dob on public.people;
create trigger people_check_dob
  before insert or update on public.people
  for each row execute function private.fn_check_people_dob();

drop trigger if exists parent_student_links_check_roles on public.parent_student_links;
create trigger parent_student_links_check_roles
  before insert or update on public.parent_student_links
  for each row execute function private.fn_check_parent_link_roles();

drop trigger if exists person_roles_audit on public.person_roles;
create trigger person_roles_audit
  after insert or update or delete on public.person_roles
  for each row execute function private.fn_audit_row();

drop trigger if exists parent_student_links_audit on public.parent_student_links;
create trigger parent_student_links_audit
  after insert or update or delete on public.parent_student_links
  for each row execute function private.fn_audit_row();

-- ---------------------------------------------------------------------------
-- 8. Row level security and grants
-- ---------------------------------------------------------------------------
-- Supabase grants ALL on new public tables to anon/authenticated by default.
-- Take it back first, then grant only what a policy also allows.

alter table public.people enable row level security;
alter table public.profiles enable row level security;
alter table public.person_roles enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.audit_log enable row level security;

revoke all on table public.people from anon, authenticated;
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.person_roles from anon, authenticated;
revoke all on table public.parent_student_links from anon, authenticated;
revoke all on table public.audit_log from anon, authenticated;

grant select, insert, update on table public.people to authenticated;
grant select on table public.profiles to authenticated;
grant select on table public.person_roles to authenticated;
grant select, insert, update on table public.parent_student_links to authenticated;
grant select on table public.audit_log to authenticated;
-- No DELETE anywhere, and no INSERT/UPDATE/DELETE on audit_log: append-only.

-- people: self, or the staff who administer records. Teachers see only
-- themselves until can_view_person() arrives with enrollments in step 3.
drop policy if exists people_select on public.people;
create policy people_select on public.people
  for select to authenticated
  using (
    id = (select private.current_person_id())
    or (select private.is_any_role(
      array['admin', 'principal', 'vice_principal', 'coordinator', 'accountant', 'receptionist']::text[]
    ))
  );

drop policy if exists people_insert on public.people;
create policy people_insert on public.people
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

drop policy if exists people_update on public.people;
create policy people_update on public.people
  for update to authenticated
  using (
    id = (select private.current_person_id())
    or (select private.is_any_role(array['admin', 'receptionist']::text[]))
  )
  with check (
    id = (select private.current_person_id())
    or (select private.is_any_role(array['admin', 'receptionist']::text[]))
  );

-- profiles: own row, or admin/principal.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_admin_or_principal())
  );

-- person_roles: own grants, or admin/principal. All writes go through
-- private.grant_role(), so no INSERT/UPDATE/DELETE policy is defined.
drop policy if exists person_roles_select on public.person_roles;
create policy person_roles_select on public.person_roles
  for select to authenticated
  using (
    person_id = (select private.current_person_id())
    or (select private.is_admin_or_principal())
  );

-- parent_student_links: the parent, the student, or office staff.
drop policy if exists parent_student_links_select on public.parent_student_links;
create policy parent_student_links_select on public.parent_student_links
  for select to authenticated
  using (
    parent_person_id = (select private.current_person_id())
    or student_person_id = (select private.current_person_id())
    or (select private.is_any_role(
      array['admin', 'principal', 'vice_principal', 'receptionist']::text[]
    ))
  );

drop policy if exists parent_student_links_insert on public.parent_student_links;
create policy parent_student_links_insert on public.parent_student_links
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

drop policy if exists parent_student_links_update on public.parent_student_links;
create policy parent_student_links_update on public.parent_student_links
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'receptionist', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'receptionist', 'principal']::text[])));

-- audit_log: admin/principal read only. No client write policy exists at all.
drop policy if exists audit_log_admin_select on public.audit_log;
create policy audit_log_admin_select on public.audit_log
  for select to authenticated
  using ((select private.is_admin_or_principal()));

commit;
