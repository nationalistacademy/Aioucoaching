-- ============================================================================
-- College Management System (CMS) — Part F step 4b: gate scan and reporting
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Builds on 20261129150000_attendance.sql and adds the two pieces that step 4
-- deliberately left out:
--
--   1. private.record_gate_scan(device_token, card_token, event_type, meta)
--      The only path that can create a method = 'qr' gate event. It checks the
--      hashed device token against an active device, hashes the presented card
--      token and requires an active, unexpired card for an active person,
--      rate-limits the device, suppresses an accidental double scan, inserts
--      the event already approved and rebuilds that person's daily row.
--   2. public.record_gate_scan(...) — the thin public wrapper PostgREST exposes.
--   3. public.attendance_class_summary — month-wise, per class_subject register
--      summary declared `security_invoker = true`, so the caller's own RLS on
--      attendance_class_records decides which rows are aggregated.
--   4. One constraint adjustment: the automatic approval below has no human
--      reviewer, so an approved QR event may carry reviewed_at without
--      reviewed_by. A manual approval still needs a real reviewer.
--
-- Nothing here stores a plaintext device or card token: both arrive once, are
-- hashed in the function and only their SHA-256 hex digest is compared.
--
-- Safe to re-run: the constraint is dropped before it is re-added, functions
-- and the view are replaced, and grants are re-stated. Nothing drops data.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Review constraint: allow a system-approved QR row
-- ---------------------------------------------------------------------------
-- Step 4 required reviewed_by for every approved event, which no automatic scan
-- can supply. The rule now is:
--   * any approved event needs evidence of review, and
--   * a manual/qr event approved by a person needs reviewed_by, while
--   * an automatically approved QR scan records the decision time only.
-- The event's own device token, card validity and the function's rate limit are
-- what justify that automatic approval, so the row is never silently unreviewed.

alter table public.attendance_gate_events
  drop constraint if exists attendance_gate_events_approved_needs_reviewer_check;

alter table public.attendance_gate_events
  add constraint attendance_gate_events_approved_needs_reviewer_check check (
    review_status <> 'approved'
    or reviewed_by is not null
    or (method = 'qr' and reviewed_at is not null)
  );

-- ---------------------------------------------------------------------------
-- 2. private.record_gate_scan(...)
-- ---------------------------------------------------------------------------
-- Phase-1 decisions, all documented in the schema spec:
--   * The scanner has no user account, so it authenticates with a long random
--     device token whose hash is stored in attendance_devices.api_key_hash.
--     The function is therefore executable by anon as well as authenticated.
--     Brute force is impractical (>= 32 random characters, hashed), the device
--     is rate-limited, and only a valid card token produces a row.
--   * A card is usable only when it is 'active', not expired, and its person is
--     active. Lost/revoked/expired cards and inactive people are rejected.
--   * Review default: a scan that passed all of the above is inserted as
--     'approved' (reviewed_at set, reviewed_by null), so daily attendance is
--     never silently empty. Nothing in phase 1 flags a valid scan for review;
--     manual entries keep the column default 'pending_review'.
--   * Duplicate suppression: the same person, device and event_type inside 60
--     seconds returns the earlier event with duplicate = true instead of
--     inserting a second row. This absorbs scanner retries without hiding a
--     genuine later re-entry.
--   * Rate limit: 120 scans per device per rolling minute by default. The
--     internal setting cms.gate_scan_rate_limit may lower or raise it for a
--     deployment; it can only be set by a database role, never by a client.
--   * event_type is check_in or check_out only. A 'correction' is a human
--     decision and must not be produced by a scanner.
--   * The daily row is rebuilt in the same call through the sanctioned
--     derivation function; check_out alone leaves the day unchanged.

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
  v_now        timestamptz := now();
  v_device     public.attendance_devices;
  v_card       public.id_cards;
  v_existing   public.attendance_gate_events;
  v_event      public.attendance_gate_events;
  v_recent     integer;
  v_device_key text;
  v_card_key   text;
begin
  -- Device tokens and card tokens are opaque high-entropy strings. Anything
  -- short is rejected before any hash lookup, so a guessed value cannot even
  -- reach the comparison.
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

  v_limit := coalesce(
    nullif(current_setting('cms.gate_scan_rate_limit', true), '')::integer,
    120
  );
  if v_limit < 1 then
    v_limit := 120;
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
    and e.created_at > v_now - interval '60 seconds'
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
    (v_now at time zone 'Asia/Karachi')::date
  );

  return query
    select v_event.id, v_event.person_id, v_event.event_type,
           v_event.event_at, v_event.review_status, false;
end;
$fn$;

comment on function private.record_gate_scan(text, text, text, jsonb) is
  'Only writer of method = qr gate events: validates the hashed device token and active card, rate-limits, suppresses a 60-second duplicate, inserts an approved event and rebuilds the daily row.';

-- ---------------------------------------------------------------------------
-- 3. public.record_gate_scan(...) — the exposed wrapper
-- ---------------------------------------------------------------------------
-- PostgREST exposes the public schema only, so the caller-facing function is a
-- pass-through. It is security definer for the same reason the private function
-- is: the scanner has no table privileges of its own.

create or replace function public.record_gate_scan(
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
language sql
security definer
set search_path = ''
as $fn$
  select *
  from private.record_gate_scan(p_device_token, p_card_token, p_event_type, p_device_meta);
$fn$;

comment on function public.record_gate_scan(text, text, text, jsonb) is
  'Gate scanner entry point. Authenticates by device token, never by user session; returns the created or deduplicated event.';

revoke all on function private.record_gate_scan(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.record_gate_scan(text, text, text, jsonb) from public;
grant execute on function public.record_gate_scan(text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. public.attendance_class_summary
-- ---------------------------------------------------------------------------
-- Month-wise register summary per class_subject. `security_invoker = true`
-- means the view runs with the caller's privileges, so the SELECT policies on
-- attendance_class_records decide the rows: a teacher aggregates only their own
-- class_subject, a student or verified parent only that student's rows, and
-- office/leadership staff see the section. A caller with no matching rows gets
-- an empty summary rather than an error.
--
-- attendance_percent counts present + late as attended; leave and excused are
-- recorded separately and excluded from the numerator.

create or replace view public.attendance_class_summary
with (security_invoker = true)
as
select
  cs.session_id,
  cs.class_id,
  cs.section_id,
  cs.id                                            as class_subject_id,
  c.name                                           as class_name,
  s.name                                           as section_name,
  sub.code                                         as subject_code,
  sub.name                                         as subject_name,
  date_trunc('month', r.session_date)::date        as summary_month,
  count(*)::integer                                as records_total,
  count(distinct r.student_person_id)::integer      as student_count,
  count(*) filter (where r.status = 'present')::integer as present_count,
  count(*) filter (where r.status = 'absent')::integer  as absent_count,
  count(*) filter (where r.status = 'late')::integer    as late_count,
  count(*) filter (where r.status = 'leave')::integer   as leave_count,
  count(*) filter (where r.status = 'excused')::integer as excused_count,
  round(
    100.0 * count(*) filter (where r.status in ('present', 'late')) / count(*),
    2
  )                                                as attendance_percent
from public.attendance_class_records r
join public.class_subjects cs on cs.id = r.class_subject_id
join public.classes c on c.id = cs.class_id
join public.sections s on s.id = cs.section_id
join public.subjects sub on sub.id = cs.subject_id
group by
  cs.session_id,
  cs.class_id,
  cs.section_id,
  cs.id,
  c.name,
  s.name,
  sub.code,
  sub.name,
  date_trunc('month', r.session_date);

comment on view public.attendance_class_summary is
  'Month-wise class register summary per class_subject. security_invoker = true: the caller''s RLS on attendance_class_records decides the aggregated rows. attendance_percent counts present + late as attended.';

revoke all on public.attendance_class_summary from public, anon;
grant select on public.attendance_class_summary to authenticated;

commit;
