-- CMS project only: one-to-one identity bridge to the existing AIOU Coaching LMS.
-- Source-only until separately reviewed and approved for the CMS Supabase project.
begin;

create schema if not exists private;
-- Preserve existing private-schema grants used by other CMS workflows.
grant usage on schema private to service_role;

create table if not exists private.student_identity_link_codes (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete restrict,
  code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_by_lms_user_id uuid,
  redeemed_at timestamptz,
  revoked_at timestamptz,
  constraint student_identity_link_codes_expiry_check check (expires_at > created_at)
);

create index if not exists student_identity_link_codes_person_idx
  on private.student_identity_link_codes(person_id, created_at desc);

create table if not exists private.student_identity_links (
  id uuid primary key default gen_random_uuid(),
  cms_person_id uuid not null unique references public.people(id) on delete restrict,
  lms_user_id uuid not null unique,
  lms_student_id uuid not null unique,
  linked_at timestamptz not null default now()
);

alter table private.student_identity_link_codes enable row level security;
alter table private.student_identity_links enable row level security;
revoke all on private.student_identity_link_codes from public, anon, authenticated;
revoke all on private.student_identity_links from public, anon, authenticated;
grant all on private.student_identity_link_codes to service_role;
grant all on private.student_identity_links to service_role;

create or replace function private.issue_student_identity_link_code(
  p_person_id uuid,
  p_code_hash text,
  p_created_by uuid,
  p_expires_at timestamptz
)
returns table(code_id uuid, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1
    from public.people p
    join public.enrollments e on e.student_person_id = p.id
    where p.id = p_person_id
      and p.person_type = 'student'
      and p.status = 'active'
      and e.status = 'active'
      and nullif(btrim(e.roll_no), '') is not null
  ) then
    raise exception 'Active student record and roll number required';
  end if;

  update private.student_identity_link_codes
  set revoked_at = now()
  where person_id = p_person_id
    and redeemed_at is null
    and revoked_at is null;

  insert into private.student_identity_link_codes(person_id, code_hash, created_by, expires_at)
  values (p_person_id, p_code_hash, p_created_by, p_expires_at)
  returning id into v_id;

  return query
  select c.id, c.expires_at
  from private.student_identity_link_codes c
  where c.id = v_id;
end;
$$;

create or replace function private.redeem_student_identity_link_code(
  p_code_hash text,
  p_lms_user_id uuid,
  p_lms_student_id uuid,
  p_email text,
  p_roll_no text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code private.student_identity_link_codes%rowtype;
  v_person_email text;
begin
  select *
  into v_code
  from private.student_identity_link_codes c
  where c.code_hash = p_code_hash
    and c.redeemed_at is null
    and c.revoked_at is null
    and c.expires_at > now()
  for update;

  if not found then
    raise exception 'Link code is invalid, expired, used, or revoked';
  end if;

  select lower(btrim(p.email))
  into v_person_email
  from public.people p
  where p.id = v_code.person_id
    and p.person_type = 'student'
    and p.status = 'active';

  if v_person_email is null
     or v_person_email <> lower(btrim(coalesce(p_email, ''))) then
    raise exception 'Verified email does not match the CMS student record';
  end if;

  if nullif(btrim(coalesce(p_roll_no, '')), '') is null
     or lower(btrim(coalesce((
       select e.roll_no
       from public.enrollments e
       where e.student_person_id = v_code.person_id
         and e.status = 'active'
       order by e.enrolled_on desc
       limit 1
     ), ''))) <> lower(btrim(p_roll_no)) then
    raise exception 'Latest active CMS enrollment does not match the LMS student record';
  end if;

  if exists (
    select 1
    from private.student_identity_links l
    where l.cms_person_id = v_code.person_id
       or l.lms_user_id = p_lms_user_id
       or l.lms_student_id = p_lms_student_id
  ) then
    raise exception 'CMS or LMS student identity is already linked';
  end if;

  insert into private.student_identity_links(cms_person_id, lms_user_id, lms_student_id)
  values (v_code.person_id, p_lms_user_id, p_lms_student_id);

  update private.student_identity_link_codes
  set redeemed_by_lms_user_id = p_lms_user_id,
      redeemed_at = now()
  where id = v_code.id;

  return true;
end;
$$;

revoke all on function private.issue_student_identity_link_code(uuid, text, uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.redeem_student_identity_link_code(text, uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function private.issue_student_identity_link_code(uuid, text, uuid, timestamptz) to service_role;
grant execute on function private.redeem_student_identity_link_code(text, uuid, uuid, text, text) to service_role;

commit;
