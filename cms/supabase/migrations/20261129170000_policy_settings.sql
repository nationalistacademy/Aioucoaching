-- ============================================================================
-- College Management System (CMS) — Part F step 4c: typed, versioned policy
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Every later step needs institution policy values that are not schema: the
-- late/grace rule, the grading scale, fee due dates, the discount ceiling and
-- the gate-scan rate limit. Hardcoding them in functions makes the value
-- invisible and unversioned, and a plain key/value text table makes it typeless.
-- This migration adds both halves of the answer:
--
--   1. public.setting_definitions — the typed registry. Each key declares its
--      value_type, unit, description, optional numeric range, optional allowed
--      text values and whether students/parents may read it.
--   2. public.setting_values — one row per policy version: an inclusive
--      effective_from, an exclusive effective_to (null = still in force), a
--      required change_reason, created_by and created_at. Overlapping versions
--      of the same key are refused by a trigger, so at most one value is in
--      force on any given business date.
--   3. private.business_timezone() / private.business_date() — the single
--      Asia/Karachi definition of "today". Every policy cutoff and attendance
--      day boundary resolves through it instead of repeating a timezone literal.
--   4. private.setting_value() and the typed private.setting_int(),
--      setting_numeric(), setting_boolean() and setting_text() resolvers, so
--      rule code reads a versioned value instead of a magic constant.
--   5. private.set_policy_setting() + its public wrapper — the only client write
--      path. Admin/principal only, never retroactive, closes the previous open
--      version and audits the change through private.fn_audit_row().
--   6. public.current_policy_settings — a security_invoker view of today's value
--      per key for the app; the base-table RLS decides what a caller may see.
--   7. The gate-scan function now takes its rate limit and duplicate window from
--      these settings (defaults 120/min and 60s), replacing the old
--      `cms.gate_scan_rate_limit` database-only GUC so there is one source of
--      truth.
--
-- Seeded policy (all effective 2026-11-29, the day the project was created):
--   institution.business_timezone        text     Asia/Karachi (pinned)
--   attendance.gate_scan_rate_limit      integer  120 scans/minute/device
--   attendance.duplicate_scan_window_sec integer  60 seconds
--   attendance.late_grace_minutes        integer  15 minutes
--   academic.grading_scale               json     0-100 bands A+..F
--   fees.invoice_due_days                integer  14 days after issue
--   fees.default_due_day                 integer  10th of the month
--   fees.discount_limit_percent          numeric  10.00 percent
--
-- Safe to re-run: tables use `if not exists`, definitions and seed versions are
-- inserted only when absent, functions/views/triggers are replaced, and no
-- statement drops or deletes data. A policy change is a new version; nothing in
-- this file rewrites history.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Business timezone helpers
-- ---------------------------------------------------------------------------
-- Karachi is UTC+5 with no daylight saving, but the point is not the offset:
-- every policy boundary must be computed from one named zone. Functions with
-- search_path = '' are safe because pg_catalog is always searched implicitly.

create or replace function private.business_timezone()
returns text
language sql
immutable
set search_path = ''
as $fn$
  select 'Asia/Karachi'::text;
$fn$;

comment on function private.business_timezone() is
  'The institution business timezone. Asia/Karachi is pinned: changing it needs a migration that also re-checks stored business dates.';

create or replace function private.business_date(p_at timestamptz default now())
returns date
language sql
stable
set search_path = ''
as $fn$
  select (coalesce(p_at, now()) at time zone 'Asia/Karachi')::date;
$fn$;

comment on function private.business_date(timestamptz) is
  'Calendar date in Asia/Karachi for a timestamptz. Every policy cutoff and attendance day boundary uses this, never the server UTC date.';

-- ---------------------------------------------------------------------------
-- 2. setting_definitions — the typed registry
-- ---------------------------------------------------------------------------
-- A definition is not versioned: it says what a key means and which type it
-- holds. The composite unique key (setting_key, value_type) lets setting_values
-- carry a foreign key, so a value can never claim a type its definition does not
-- declare.

create table if not exists public.setting_definitions (
  setting_key     text primary key,
  value_type      text not null,
  unit            text,
  description     text not null,
  min_value       numeric,
  max_value       numeric,
  allowed_values  text[],
  is_public       boolean not null default false,
  created_at      timestamptz not null default now(),
  constraint setting_definitions_key_check check (
    setting_key ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'
  ),
  constraint setting_definitions_type_check check (
    value_type in ('integer', 'numeric', 'boolean', 'text', 'json')
  ),
  constraint setting_definitions_description_check check (
    length(btrim(description)) between 5 and 500
  ),
  constraint setting_definitions_unit_check check (
    unit is null or length(btrim(unit)) between 1 and 40
  ),
  constraint setting_definitions_range_check check (
    min_value is null or max_value is null or max_value >= min_value
  ),
  constraint setting_definitions_allowed_check check (
    allowed_values is null or cardinality(allowed_values) between 1 and 50
  ),
  constraint setting_definitions_key_type_key unique (setting_key, value_type)
);

comment on table public.setting_definitions is
  'Typed registry of institution policy keys: value type, range, allowed values and whether students may read the value.';
comment on column public.setting_definitions.is_public is
  'True for policy a student or parent may read (grading scale, due date). False hides the current and historical values from non-staff.';

-- ---------------------------------------------------------------------------
-- 3. setting_values — effective-dated policy versions
-- ---------------------------------------------------------------------------
-- Exactly one typed value column is populated per row, chosen by value_type.
-- effective_from is inclusive, effective_to exclusive; null means "still in
-- force". A policy change inserts a new version; it never rewrites the old one.

create table if not exists public.setting_values (
  id              uuid primary key default gen_random_uuid(),
  setting_key     text not null,
  value_type      text not null,
  value_int       bigint,
  value_numeric   numeric,
  value_boolean   boolean,
  value_text      text,
  value_json      jsonb,
  effective_from  date not null default ((now() at time zone 'Asia/Karachi')::date),
  effective_to    date,
  change_reason   text not null,
  created_by      uuid references public.people (id) on delete set null,
  created_at      timestamptz not null default now(),
  constraint setting_values_definition_fkey
    foreign key (setting_key, value_type)
    references public.setting_definitions (setting_key, value_type),
  constraint setting_values_type_check check (
    value_type in ('integer', 'numeric', 'boolean', 'text', 'json')
  ),
  constraint setting_values_one_value_check check (
    num_nonnulls(value_int, value_numeric, value_boolean, value_text, value_json) = 1
  ),
  constraint setting_values_matches_type_check check (
    (value_type = 'integer' and value_int is not null)
    or (value_type = 'numeric' and value_numeric is not null)
    or (value_type = 'boolean' and value_boolean is not null)
    or (value_type = 'text' and value_text is not null)
    or (value_type = 'json' and value_json is not null)
  ),
  constraint setting_values_window_check check (
    effective_to is null or effective_to > effective_from
  ),
  constraint setting_values_reason_check check (
    length(btrim(change_reason)) between 3 and 500
  ),
  constraint setting_values_key_date_key unique (setting_key, effective_from)
);

comment on table public.setting_values is
  'Effective-dated policy versions. Written only through private.set_policy_setting(); one version per key is in force on any business date.';
comment on column public.setting_values.effective_from is
  'Inclusive start of this version, as an Asia/Karachi business date.';
comment on column public.setting_values.effective_to is
  'Exclusive end of this version; null means the version is still in force.';
comment on column public.setting_values.created_by is
  'The admin/principal person who set the version. Null only for a version seeded by a migration.';

create index if not exists setting_values_key_from_idx
  on public.setting_values (setting_key, effective_from desc);
create index if not exists setting_values_open_idx
  on public.setting_values (setting_key) where effective_to is null;

-- ---------------------------------------------------------------------------
-- 4. Validation triggers
-- ---------------------------------------------------------------------------

-- Type/range/allowed-value validation plus overlap prevention. The advisory
-- lock is per key so two concurrent admin writes cannot both pass the overlap
-- check: the second waits, then sees the first row.
create or replace function private.fn_check_setting_value()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_def       public.setting_definitions;
  v_value     numeric;
  v_overlap   uuid;
  v_item      jsonb;
  v_min       numeric;
  v_max       numeric;
  v_prev_max  numeric;
  v_count     integer;
begin
  select d.*
    into v_def
  from public.setting_definitions d
  where d.setting_key = new.setting_key
    and d.value_type = new.value_type;

  if not found then
    raise exception 'setting % has no definition for type %', new.setting_key, new.value_type
      using errcode = '23503';
  end if;

  v_value := case new.value_type
               when 'integer' then new.value_int::numeric
               when 'numeric' then new.value_numeric
               else null
             end;

  if v_value is not null then
    if v_def.min_value is not null and v_value < v_def.min_value then
      raise exception 'setting % must be at least %', new.setting_key, v_def.min_value
        using errcode = '23514';
    end if;
    if v_def.max_value is not null and v_value > v_def.max_value then
      raise exception 'setting % must be at most %', new.setting_key, v_def.max_value
        using errcode = '23514';
    end if;
  end if;

  if new.value_type = 'text' then
    if v_def.allowed_values is not null
       and not (new.value_text = any (v_def.allowed_values)) then
      raise exception 'setting % must be one of %', new.setting_key, v_def.allowed_values
        using errcode = '23514';
    end if;
  end if;

  -- The timezone is deliberately not adjustable through the API: a different
  -- business timezone changes the meaning of stored business dates, so it needs
  -- its own migration and review.
  if new.setting_key = 'institution.business_timezone'
     and new.value_text is distinct from 'Asia/Karachi' then
    raise exception 'institution.business_timezone is pinned to Asia/Karachi'
      using errcode = '23514';
  end if;

  -- The grading scale is typed JSON, not free-form text: bands must cover 0-100
  -- contiguously, each band needs a grade and a GPA, and no band may overlap.
  if new.setting_key = 'academic.grading_scale' and new.value_type = 'json' then
    if new.value_json is null or jsonb_typeof(new.value_json) <> 'array' then
      raise exception 'academic.grading_scale must be a JSON array of bands'
        using errcode = '23514';
    end if;

    v_count := jsonb_array_length(new.value_json);
    if v_count < 2 or v_count > 30 then
      raise exception 'academic.grading_scale must have between 2 and 30 bands'
        using errcode = '23514';
    end if;

    v_prev_max := null;
    for v_item in select * from jsonb_array_elements(new.value_json) loop
      if jsonb_typeof(v_item) <> 'object'
         or not (v_item ? 'min' and v_item ? 'max' and v_item ? 'grade' and v_item ? 'gpa') then
        raise exception 'each grading band needs min, max, grade and gpa'
          using errcode = '23514';
      end if;

      if jsonb_typeof(v_item -> 'grade') <> 'string'
         or length(btrim(v_item ->> 'grade')) not between 1 and 4 then
        raise exception 'each grading band needs a grade of 1-4 characters'
          using errcode = '23514';
      end if;

      begin
        v_min := (v_item ->> 'min')::numeric;
        v_max := (v_item ->> 'max')::numeric;
        perform (v_item ->> 'gpa')::numeric;
      exception when others then
        raise exception 'grading band min, max and gpa must be numbers'
          using errcode = '23514';
      end;

      if v_min < 0 or v_max > 100 or v_max <= v_min then
        raise exception 'grading band must satisfy 0 <= min < max <= 100'
          using errcode = '23514';
      end if;

      if v_prev_max is null then
        if v_min <> 0 then
          raise exception 'the grading scale must start at 0' using errcode = '23514';
        end if;
      elsif v_min <> v_prev_max then
        raise exception 'grading bands must be contiguous: expected min % but found %',
          v_prev_max, v_min using errcode = '23514';
      end if;

      v_prev_max := v_max;
    end loop;

    if v_prev_max <> 100 then
      raise exception 'the grading scale must end at 100' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    perform pg_advisory_xact_lock(hashtext(new.setting_key));
  else
    perform pg_advisory_xact_lock(hashtext(new.setting_key));
  end if;

  select s.id
    into v_overlap
  from public.setting_values s
  where s.setting_key = new.setting_key
    and s.id <> new.id
    and daterange(s.effective_from, s.effective_to, '[)')
        && daterange(new.effective_from, new.effective_to, '[)')
  limit 1;

  if v_overlap is not null then
    raise exception 'policy % already has a version overlapping % to %',
      new.setting_key, new.effective_from, coalesce(new.effective_to::text, 'infinity')
      using errcode = '23P01';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_check_setting_value() from public, anon, authenticated;

-- A policy row is append-only in substance: the key, its type, the start date
-- and the author never change. Closing a version (effective_to) and correcting
-- the value of the current same-day version are the only allowed updates, and
-- both are audited. DELETE is refused outright; history is never removed.
create or replace function private.fn_guard_setting_value()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if tg_op = 'DELETE' then
    raise exception 'policy versions are append-only; add a new version instead of deleting'
      using errcode = '42501';
  end if;

  if new.setting_key is distinct from old.setting_key
     or new.value_type is distinct from old.value_type
     or new.effective_from is distinct from old.effective_from
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at
     or new.id is distinct from old.id then
    raise exception 'a policy version may only change its value, reason or end date'
      using errcode = '42501';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_guard_setting_value() from public, anon, authenticated;

-- Trigger names matter: PostgreSQL fires same-timing triggers in name order,
-- and the guard must run first. Otherwise a request that changes a key would be
-- reported as an overlapping range by the validator instead of the clearer
-- "a policy version may only change its value, reason or end date" refusal.
drop trigger if exists setting_values_guard on public.setting_values;
create trigger setting_values_guard
  before update or delete on public.setting_values
  for each row execute function private.fn_guard_setting_value();

drop trigger if exists setting_values_validate on public.setting_values;
create trigger setting_values_validate
  before insert or update on public.setting_values
  for each row execute function private.fn_check_setting_value();

drop trigger if exists setting_values_check on public.setting_values;

drop trigger if exists setting_values_audit on public.setting_values;
create trigger setting_values_audit
  after insert or update or delete on public.setting_values
  for each row execute function private.fn_audit_row();

-- ---------------------------------------------------------------------------
-- 5. Typed resolvers
-- ---------------------------------------------------------------------------
-- setting_value() returns the typed value as jsonb for one key on a business
-- date (default: today in Asia/Karachi). It returns null when a key has no
-- version in force, so a caller can supply a documented fallback instead of
-- failing a scan because seeding is incomplete. The typed helpers refuse a
-- value whose JSON type does not match, which turns a mis-seeded key into a
-- loud error rather than a silently ignored rule.

create or replace function private.setting_value(p_key text, p_as_of date default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select case s.value_type
           when 'integer' then to_jsonb(s.value_int)
           when 'numeric' then to_jsonb(s.value_numeric)
           when 'boolean' then to_jsonb(s.value_boolean)
           when 'text' then to_jsonb(s.value_text)
           else s.value_json
         end
  from public.setting_values s
  where s.setting_key = p_key
    and s.effective_from <= coalesce(p_as_of, (now() at time zone 'Asia/Karachi')::date)
    and (s.effective_to is null
         or s.effective_to > coalesce(p_as_of, (now() at time zone 'Asia/Karachi')::date))
  order by s.effective_from desc
  limit 1;
$fn$;

comment on function private.setting_value(text, date) is
  'The typed policy value in force for a key on an Asia/Karachi business date (default today), or null when none is in force.';

create or replace function private.setting_int(p_key text, p_as_of date default null)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v jsonb := private.setting_value(p_key, p_as_of);
  v_num numeric;
begin
  if v is null then
    return null;
  end if;
  if jsonb_typeof(v) <> 'number' then
    raise exception 'setting % is not an integer', p_key using errcode = '42804';
  end if;
  v_num := (v #>> '{}')::numeric;
  if v_num <> trunc(v_num) then
    raise exception 'setting % is not an integer', p_key using errcode = '42804';
  end if;
  return v_num::bigint;
end;
$fn$;

create or replace function private.setting_numeric(p_key text, p_as_of date default null)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v jsonb := private.setting_value(p_key, p_as_of);
begin
  if v is null then
    return null;
  end if;
  if jsonb_typeof(v) <> 'number' then
    raise exception 'setting % is not numeric', p_key using errcode = '42804';
  end if;
  return (v #>> '{}')::numeric;
end;
$fn$;

create or replace function private.setting_boolean(p_key text, p_as_of date default null)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v jsonb := private.setting_value(p_key, p_as_of);
begin
  if v is null then
    return null;
  end if;
  if jsonb_typeof(v) <> 'boolean' then
    raise exception 'setting % is not a boolean', p_key using errcode = '42804';
  end if;
  return (v #>> '{}')::boolean;
end;
$fn$;

create or replace function private.setting_text(p_key text, p_as_of date default null)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v jsonb := private.setting_value(p_key, p_as_of);
begin
  if v is null then
    return null;
  end if;
  if jsonb_typeof(v) <> 'string' then
    raise exception 'setting % is not text', p_key using errcode = '42804';
  end if;
  return v #>> '{}';
end;
$fn$;

revoke all on function private.business_timezone() from public, anon;
revoke all on function private.business_date(timestamptz) from public, anon;
revoke all on function private.setting_value(text, date) from public, anon;
revoke all on function private.setting_int(text, date) from public, anon;
revoke all on function private.setting_numeric(text, date) from public, anon;
revoke all on function private.setting_boolean(text, date) from public, anon;
revoke all on function private.setting_text(text, date) from public, anon;

grant execute on function private.business_timezone() to authenticated;
grant execute on function private.business_date(timestamptz) to authenticated;
grant execute on function private.setting_value(text, date) to authenticated;
grant execute on function private.setting_int(text, date) to authenticated;
grant execute on function private.setting_numeric(text, date) to authenticated;
grant execute on function private.setting_boolean(text, date) to authenticated;
grant execute on function private.setting_text(text, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. private.set_policy_setting — the only client write path
-- ---------------------------------------------------------------------------
-- Rules, in order:
--   * the caller must be an active admin or principal (not an accountant, who
--     may read the discount ceiling but not raise it)
--   * the key must exist in the registry and the value must match its type
--   * a version may start today or later, never in the past, so history is not
--     silently rewritten; a same-day correction updates the version in force
--   * a forward-dated change closes the previous open version at the new start
--   * every write is audited by the setting_values_audit trigger

create or replace function private.set_policy_setting(
  p_key text,
  p_value jsonb,
  p_effective_from date default null,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor   uuid := private.current_person_id();
  v_today   date := private.business_date();
  v_def     public.setting_definitions;
  v_latest  public.setting_values;
  v_from    date;
  v_id      uuid;
  v_int     bigint;
  v_num     numeric;
  v_bool    boolean;
  v_text    text;
  v_json    jsonb;
begin
  if v_actor is null
     or not private.is_any_role(array['admin', 'principal']::text[]) then
    raise exception 'only an active admin or principal can change institution policy'
      using errcode = '42501';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'a change reason of at least 3 characters is required'
      using errcode = '22023';
  end if;

  select d.*
    into v_def
  from public.setting_definitions d
  where d.setting_key = p_key;

  if not found then
    raise exception 'unknown policy key %', p_key using errcode = '22023';
  end if;

  v_from := coalesce(p_effective_from, v_today);
  if v_from < v_today then
    raise exception 'a policy version cannot start in the past (% is before %)', v_from, v_today
      using errcode = '22023';
  end if;

  if p_value is null then
    raise exception 'a policy value is required' using errcode = '22023';
  end if;

  case v_def.value_type
    when 'integer' then
      if jsonb_typeof(p_value) <> 'number'
         or (p_value #>> '{}')::numeric <> trunc((p_value #>> '{}')::numeric) then
        raise exception 'policy % expects an integer', p_key using errcode = '22023';
      end if;
      v_int := (p_value #>> '{}')::bigint;
    when 'numeric' then
      if jsonb_typeof(p_value) <> 'number' then
        raise exception 'policy % expects a number', p_key using errcode = '22023';
      end if;
      v_num := (p_value #>> '{}')::numeric;
    when 'boolean' then
      if jsonb_typeof(p_value) <> 'boolean' then
        raise exception 'policy % expects a boolean', p_key using errcode = '22023';
      end if;
      v_bool := (p_value #>> '{}')::boolean;
    when 'text' then
      if jsonb_typeof(p_value) <> 'string' then
        raise exception 'policy % expects text', p_key using errcode = '22023';
      end if;
      v_text := p_value #>> '{}';
    else
      v_json := p_value;
  end case;

  select s.*
    into v_latest
  from public.setting_values s
  where s.setting_key = p_key
  order by s.effective_from desc
  limit 1;

  if found and v_latest.effective_from = v_from then
    -- Same-day correction: replace the value of the version already in force
    -- today. The guard trigger permits a value change; the audit trigger keeps
    -- the before/after trail.
    update public.setting_values
       set value_int = v_int,
           value_numeric = v_num,
           value_boolean = v_bool,
           value_text = v_text,
           value_json = v_json,
           change_reason = btrim(p_reason)
     where id = v_latest.id
     returning id into v_id;

    return v_id;
  end if;

  if found and v_latest.effective_from > v_from then
    raise exception 'a new policy version must start after the latest version (% %)',
      p_key, v_latest.effective_from using errcode = '22023';
  end if;

  if found and v_latest.effective_to is null then
    update public.setting_values
       set effective_to = v_from
     where id = v_latest.id;
  end if;

  insert into public.setting_values
    (setting_key, value_type, value_int, value_numeric, value_boolean,
     value_text, value_json, effective_from, change_reason, created_by)
  values
    (p_key, v_def.value_type, v_int, v_num, v_bool,
     v_text, v_json, v_from, btrim(p_reason), v_actor)
  returning id into v_id;

  return v_id;
end;
$fn$;

comment on function private.set_policy_setting(text, jsonb, date, text) is
  'Admin/principal-only policy change: validates type/range, refuses a past start, closes the previous open version and audits the new one.';

create or replace function public.set_policy_setting(
  p_key text,
  p_value jsonb,
  p_effective_from date default null,
  p_reason text default null
)
returns uuid
language sql
security definer
set search_path = ''
as $fn$
  select private.set_policy_setting(p_key, p_value, p_effective_from, p_reason);
$fn$;

comment on function public.set_policy_setting(text, jsonb, date, text) is
  'App-facing policy change wrapper. PostgREST exposes public only; the admin/principal check lives in the private function.';

revoke all on function private.set_policy_setting(text, jsonb, date, text) from public, anon, authenticated;
revoke all on function public.set_policy_setting(text, jsonb, date, text) from public, anon;
grant execute on function public.set_policy_setting(text, jsonb, date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. public.current_policy_settings — today's value per key
-- ---------------------------------------------------------------------------
-- security_invoker = true, so the caller's own RLS on both base tables decides
-- the rows: staff see every policy, a student or parent sees only is_public
-- policy (grading scale, due dates) and never the internal limits.

create or replace view public.current_policy_settings
with (security_invoker = true)
as
select
  d.setting_key,
  d.value_type,
  d.description,
  d.unit,
  d.is_public,
  s.effective_from,
  s.value_int,
  s.value_numeric,
  s.value_boolean,
  s.value_text,
  s.value_json,
  s.change_reason
from public.setting_definitions d
left join lateral (
  select v.*
  from public.setting_values v
  where v.setting_key = d.setting_key
    and v.effective_from <= private.business_date()
    and (v.effective_to is null or v.effective_to > private.business_date())
  order by v.effective_from desc
  limit 1
) s on true;

comment on view public.current_policy_settings is
  'The policy version in force today (Asia/Karachi) for every registry key. security_invoker = true: RLS on setting_definitions/setting_values decides visibility.';

revoke all on public.current_policy_settings from public, anon;
grant select on public.current_policy_settings to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Seed definitions and initial versions
-- ---------------------------------------------------------------------------
-- Definitions are inserted once and not overwritten on re-run: changing what a
-- key means is a reviewed migration, not something a push should do silently.

insert into public.setting_definitions
  (setting_key, value_type, unit, description, min_value, max_value, allowed_values, is_public)
values
  ('institution.business_timezone', 'text', null,
   'The institution business timezone used for every policy cutoff and attendance day boundary. Pinned to Asia/Karachi.',
   null, null, array['Asia/Karachi']::text[], true),
  ('attendance.gate_scan_rate_limit', 'integer', 'scans/minute/device',
   'Maximum gate scans one device may submit in a rolling minute before further scans are refused.',
   1, 6000, null, false),
  ('attendance.duplicate_scan_window_seconds', 'integer', 'seconds',
   'Window in which the same person, device and event type is treated as one scan and the earlier event is returned.',
   1, 600, null, false),
  ('attendance.late_grace_minutes', 'integer', 'minutes',
   'Minutes after the scheduled start before class attendance is marked late rather than present.',
   0, 240, null, true),
  ('academic.grading_scale', 'json', null,
   'Grading bands covering 0-100: each band has min (inclusive), max (exclusive), grade and gpa. Bands must be contiguous.',
   null, null, null, true),
  ('fees.invoice_due_days', 'integer', 'days',
   'Days after the invoice issue date on which payment is due.',
   1, 180, null, true),
  ('fees.default_due_day', 'integer', 'day of month',
   'Default day of the month a monthly fee is due when no fee structure overrides it.',
   1, 28, null, true),
  ('fees.discount_limit_percent', 'numeric', 'percent',
   'Discount ceiling an accountant may apply without principal approval, as a percentage of the invoice subtotal.',
   0, 100, null, false)
on conflict (setting_key) do nothing;

-- insert ... select with a not-exists guard rather than on conflict: the
-- overlap trigger runs before conflict resolution, so a conflicting seed row
-- would raise instead of being skipped on a re-run.
insert into public.setting_values
  (setting_key, value_type, effective_from, change_reason, value_int, value_numeric,
   value_boolean, value_text, value_json)
select seed.setting_key, seed.value_type, seed.effective_from, seed.change_reason,
       seed.value_int, seed.value_numeric, seed.value_boolean, seed.value_text, seed.value_json
from (values
  ('institution.business_timezone', 'text', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   null::bigint, null::numeric, null::boolean, 'Asia/Karachi'::text, null::jsonb),
  ('attendance.gate_scan_rate_limit', 'integer', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   120::bigint, null, null, null, null),
  ('attendance.duplicate_scan_window_seconds', 'integer', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   60::bigint, null, null, null, null),
  ('attendance.late_grace_minutes', 'integer', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   15::bigint, null, null, null, null),
  ('academic.grading_scale', 'json', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   null, null, null, null,
   '[
      {"min": 0,  "max": 40,  "grade": "F",  "gpa": 0},
      {"min": 40, "max": 50,  "grade": "E",  "gpa": 1},
      {"min": 50, "max": 60,  "grade": "D",  "gpa": 2},
      {"min": 60, "max": 70,  "grade": "C",  "gpa": 2.5},
      {"min": 70, "max": 80,  "grade": "B",  "gpa": 3},
      {"min": 80, "max": 90,  "grade": "A",  "gpa": 3.5},
      {"min": 90, "max": 100, "grade": "A+", "gpa": 4}
    ]'::jsonb),
  ('fees.invoice_due_days', 'integer', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   14::bigint, null, null, null, null),
  ('fees.default_due_day', 'integer', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   10::bigint, null, null, null, null),
  ('fees.discount_limit_percent', 'numeric', date '2026-11-29',
   'Initial policy applied with the CMS schema.',
   null, 10.00::numeric, null, null, null)
) as seed(setting_key, value_type, effective_from, change_reason,
          value_int, value_numeric, value_boolean, value_text, value_json)
where not exists (
  select 1
  from public.setting_values s
  where s.setting_key = seed.setting_key
    and s.effective_from = seed.effective_from
);

-- ---------------------------------------------------------------------------
-- 9. Gate scan reads its rules from policy
-- ---------------------------------------------------------------------------
-- The function body is otherwise identical to migration 5. Two changes:
--   * the rate limit and duplicate window come from typed, versioned settings
--     (with the old defaults as fallback), so `cms.gate_scan_rate_limit` is no
--     longer a second source of truth
--   * the daily rebuild uses private.business_date(), the single Karachi date

create or replace function private.record_gate_scan(
  p_device_token text,
  p_card_token   text,
  p_event_type   text default 'check_in',
  p_device_meta  jsonb default null
)
returns table (
  event_id      uuid,
  person_id     uuid,
  event_type    text,
  event_at      timestamptz,
  review_status text,
  duplicate     boolean
)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_limit      integer;
  v_window     integer;
  v_now        timestamptz := now();
  v_device     public.attendance_devices;
  v_card       public.id_cards;
  v_existing   public.attendance_gate_events;
  v_event      public.attendance_gate_events;
  v_recent     integer;
  v_device_key text;
  v_card_key   text;
begin
  if p_device_token is null
     or length(p_device_token) < 32
     or length(p_device_token) > 200 then
    raise exception 'invalid device token' using errcode = '28000';
  end if;

  if p_card_token is null
     or length(p_card_token) < 32
     or length(p_card_token) > 200 then
    raise exception 'invalid card token' using errcode = '28000';
  end if;

  if p_event_type is null or p_event_type not in ('check_in', 'check_out') then
    raise exception 'event type must be check_in or check_out' using errcode = '22023';
  end if;

  -- Policy-driven limits. A missing version falls back to the documented
  -- defaults rather than stopping every scan; a mis-typed value raises.
  v_limit := coalesce(private.setting_int('attendance.gate_scan_rate_limit'), 120);
  if v_limit < 1 then
    v_limit := 120;
  end if;

  v_window := coalesce(private.setting_int('attendance.duplicate_scan_window_seconds'), 60);
  if v_window < 1 then
    v_window := 60;
  end if;

  v_device_key := encode(extensions.digest(convert_to(p_device_token, 'UTF8'), 'sha256'), 'hex');
  v_card_key   := encode(extensions.digest(convert_to(p_card_token, 'UTF8'), 'sha256'), 'hex');

  select d.*
    into v_device
  from public.attendance_devices d
  where d.api_key_hash = v_device_key
    and d.status = 'active';

  if not found then
    raise exception 'device token is not recognised or the device is not active'
      using errcode = '28000';
  end if;

  select count(*)
    into v_recent
  from public.attendance_gate_events e
  where e.device_id = v_device.id
    and e.created_at > v_now - interval '1 minute';

  if v_recent >= v_limit then
    raise exception 'device rate limit reached (% scans per minute)', v_limit
      using errcode = '53400';
  end if;

  select c.*
    into v_card
  from public.id_cards c
  where c.qr_token_hash = v_card_key
    and c.status = 'active'
    and c.expires_at > v_now;

  if not found then
    raise exception 'card is not active or has expired' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.people p
    where p.id = v_card.person_id
      and p.status = 'active'
  ) then
    raise exception 'card holder is not an active person' using errcode = '28000';
  end if;

  update public.attendance_devices
     set last_seen_at = v_now
   where id = v_device.id;

  select e.*
    into v_existing
  from public.attendance_gate_events e
  where e.person_id = v_card.person_id
    and e.device_id = v_device.id
    and e.event_type = p_event_type
    and e.method = 'qr'
    and e.created_at > v_now - make_interval(secs => v_window)
  order by e.created_at desc
  limit 1;

  if found then
    return query
      select v_existing.id, v_existing.person_id, v_existing.event_type,
             v_existing.event_at, v_existing.review_status, true;
    return;
  end if;

  insert into public.attendance_gate_events
    (person_id, device_id, event_at, event_type, method,
     review_status, reviewed_at, device_meta)
  values
    (v_card.person_id, v_device.id, v_now, p_event_type, 'qr',
     'approved', v_now, p_device_meta)
  returning * into v_event;

  perform private.rebuild_attendance_daily(
    v_card.person_id,
    private.business_date(v_now)
  );

  return query
    select v_event.id, v_event.person_id, v_event.event_type,
           v_event.event_at, v_event.review_status, false;
end;
$fn$;

comment on function private.record_gate_scan(text, text, text, jsonb) is
  'Only writer of method = qr gate events: validates the hashed device token and active card, applies the policy rate limit and duplicate window, inserts an approved event and rebuilds the Asia/Karachi daily row.';

-- ---------------------------------------------------------------------------
-- 10. Row level security and grants
-- ---------------------------------------------------------------------------
-- Policy values are institution policy, not personal data, but the internal
-- limits (scan rate, discount ceiling) are staff-only. No client INSERT,
-- UPDATE or DELETE is granted on either table: writes go through
-- private.set_policy_setting() only.

alter table public.setting_definitions enable row level security;
alter table public.setting_values enable row level security;

revoke all on table public.setting_definitions from anon, authenticated;
revoke all on table public.setting_values from anon, authenticated;

grant select on table public.setting_definitions to authenticated;
grant select on table public.setting_values to authenticated;

drop policy if exists setting_definitions_select on public.setting_definitions;
create policy setting_definitions_select on public.setting_definitions
  for select to authenticated
  using (true);

drop policy if exists setting_values_select on public.setting_values;
create policy setting_values_select on public.setting_values
  for select to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1
      from public.setting_definitions d
      where d.setting_key = setting_values.setting_key
        and d.is_public
    )
  );

commit;
