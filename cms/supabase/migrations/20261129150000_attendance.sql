-- ============================================================================
-- College Management System (CMS) — Part F step 4: attendance
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Builds on steps 1-3 and creates:
--   1. public.id_cards                — hashed QR token, never the plaintext
--   2. public.attendance_devices      — gate scanners and manual terminals
--   3. public.attendance_gate_events  — append-only scan/correction stream
--   4. public.attendance_daily        — derived one-row-per-person-per-day
--   5. public.attendance_class_records— per student, per slot, per date
--   6. private.rebuild_attendance_daily(uuid, date) — the only derivation path
--   7. guard triggers: date windows, one row per person per day, the class
--      record scope (enrolled student, assigned teacher, no future dates,
--      period copied from the slot), review-column-only updates on gate
--      events, and audit rows for class-record changes
--   8. RLS policies and grants for all five tables
--
-- Deliberately NOT in this step, and not faked:
--   * private.record_gate_scan() — the scanner insert path (device token check,
--     card validity, review default). Until it exists there is NO insert policy
--     for method = 'qr', so no client can forge a scan. Manual entries from
--     security/receptionist/admin are the only client write path.
--   * public.attendance_class_summary — the reporting view (security_invoker).
--   * a late/grace rule and the institution timezone: both belong to a settings
--     table. Phase 1 uses the documented constant 'Asia/Karachi' for the day
--     boundary and derives only present/half_day/absent from approved events,
--     so no timezone-dependent hardcoded lateness exists anywhere.
--
-- Safe to re-run: tables use `if not exists`, functions `create or replace`,
-- indexes `if not exists`, policies and triggers are dropped and recreated.
-- Nothing here drops or truncates data.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. id_cards
-- ---------------------------------------------------------------------------
-- The plaintext QR token is generated once, shown once and never stored; only
-- its SHA-256 hex digest is kept, so a database leak cannot reproduce a card.

create table if not exists public.id_cards (
  id             uuid primary key default gen_random_uuid(),
  person_id      uuid not null references public.people (id) on delete restrict,
  card_no        text not null,
  qr_token_hash  text not null,
  issued_at      timestamptz not null default now(),
  expires_at     timestamptz not null,
  status         text not null default 'active',
  revoked_reason text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint id_cards_card_no_key unique (card_no),
  constraint id_cards_qr_token_hash_key unique (qr_token_hash),
  constraint id_cards_card_no_check check (card_no ~ '^[A-Z0-9/-]{4,30}$'),
  constraint id_cards_qr_token_hash_check check (qr_token_hash ~ '^[0-9a-f]{64}$'),
  constraint id_cards_expiry_check check (expires_at > issued_at),
  constraint id_cards_status_check check (status in ('active', 'lost', 'revoked', 'expired')),
  constraint id_cards_revoked_reason_check check (
    status not in ('lost', 'revoked')
    or (revoked_reason is not null and length(btrim(revoked_reason)) between 3 and 500)
  )
);

comment on table public.id_cards is
  'Person ID card. Only the SHA-256 hex digest of the QR token is stored; plaintext is never persisted.';

create index if not exists id_cards_person_status_idx
  on public.id_cards (person_id, status);

-- ---------------------------------------------------------------------------
-- 2. attendance_devices
-- ---------------------------------------------------------------------------
-- Scanner credentials are stored as hashes. The device token never appears in
-- this table, in the repository or in a client bundle.

create table if not exists public.attendance_devices (
  id            uuid primary key default gen_random_uuid(),
  device_name   text not null,
  device_type   text not null,
  location      text not null,
  api_key_hash  text,
  status        text not null default 'active',
  last_seen_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint attendance_devices_device_name_key unique (device_name),
  constraint attendance_devices_device_name_check check (
    length(btrim(device_name)) between 2 and 60
  ),
  constraint attendance_devices_device_type_check check (
    device_type in ('qr_scanner', 'manual_terminal', 'mobile')
  ),
  constraint attendance_devices_location_check check (
    length(btrim(location)) between 2 and 120
  ),
  constraint attendance_devices_api_key_hash_check check (
    api_key_hash is null or api_key_hash ~ '^[0-9a-f]{64}$'
  ),
  constraint attendance_devices_api_key_required_check check (
    device_type <> 'qr_scanner' or api_key_hash is not null
  ),
  constraint attendance_devices_status_check check (
    status in ('active', 'maintenance', 'retired')
  )
);

comment on table public.attendance_devices is
  'Gate scanners and manual terminals. QR scanners must carry an api_key_hash; no plaintext device token is stored.';

create index if not exists attendance_devices_status_idx
  on public.attendance_devices (status, device_type);

-- ---------------------------------------------------------------------------
-- 3. attendance_gate_events — append-only
-- ---------------------------------------------------------------------------
-- One row per scan or manual gate action. Nothing is updated except the review
-- columns; a correction is a new row pointing at the row it corrects.

create table if not exists public.attendance_gate_events (
  id                uuid primary key default gen_random_uuid(),
  person_id         uuid not null references public.people (id) on delete restrict,
  device_id         uuid references public.attendance_devices (id) on delete set null,
  event_at          timestamptz not null default now(),
  event_type        text not null,
  method            text not null,
  recorded_by       uuid references public.people (id) on delete set null,
  corrects_event_id uuid references public.attendance_gate_events (id) on delete restrict,
  review_status     text not null default 'pending_review',
  reviewed_by       uuid references public.people (id) on delete set null,
  reviewed_at       timestamptz,
  device_meta       jsonb,
  created_at        timestamptz not null default now(),
  constraint attendance_gate_events_event_type_check check (
    event_type in ('check_in', 'check_out', 'correction')
  ),
  constraint attendance_gate_events_method_check check (method in ('qr', 'manual')),
  constraint attendance_gate_events_review_status_check check (
    review_status in ('pending_review', 'approved', 'rejected')
  ),
  constraint attendance_gate_events_qr_needs_device_check check (
    method <> 'qr' or device_id is not null
  ),
  constraint attendance_gate_events_manual_needs_recorder_check check (
    method <> 'manual' or recorded_by is not null
  ),
  constraint attendance_gate_events_correction_needs_target_check check (
    event_type <> 'correction' or corrects_event_id is not null
  ),
  constraint attendance_gate_events_correction_not_self_check check (
    corrects_event_id is null or corrects_event_id <> id
  ),
  constraint attendance_gate_events_approved_needs_reviewer_check check (
    review_status <> 'approved' or reviewed_by is not null
  ),
  constraint attendance_gate_events_device_meta_check check (
    device_meta is null
    or (
      jsonb_typeof(device_meta) = 'object'
      and not (device_meta ? 'biometric' or device_meta ? 'face_template' or device_meta ? 'fingerprint')
    )
  )
);

comment on table public.attendance_gate_events is
  'Append-only gate scan / manual entry stream. Only review_status, reviewed_by and reviewed_at may change.';
comment on column public.attendance_gate_events.device_meta is
  'Device/battery/firmware keys only. Biometric payload keys are rejected by CHECK.';

create index if not exists attendance_gate_events_person_time_idx
  on public.attendance_gate_events (person_id, event_at desc);
create index if not exists attendance_gate_events_time_idx
  on public.attendance_gate_events (event_at);
create index if not exists attendance_gate_events_pending_idx
  on public.attendance_gate_events (review_status) where review_status = 'pending_review';
create index if not exists attendance_gate_events_corrects_idx
  on public.attendance_gate_events (corrects_event_id) where corrects_event_id is not null;

-- ---------------------------------------------------------------------------
-- 4. attendance_daily — one row per person per calendar date
-- ---------------------------------------------------------------------------
-- The derived summary that fee rules, "present today" counters and parent
-- notifications read. Written by private.rebuild_attendance_daily(); a manual,
-- confirmed row always wins over derivation.

create table if not exists public.attendance_daily (
  id              uuid primary key default gen_random_uuid(),
  person_id       uuid not null references public.people (id) on delete restrict,
  attendance_date date not null default current_date,
  first_in_at     timestamptz,
  last_out_at     timestamptz,
  worked_minutes  integer,
  status          text not null default 'absent',
  source          text not null default 'derived',
  confirmed_by    uuid references public.people (id) on delete set null,
  remarks         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint attendance_daily_person_date_key unique (person_id, attendance_date),
  constraint attendance_daily_status_check check (
    status in ('present', 'late', 'half_day', 'absent', 'leave', 'holiday')
  ),
  constraint attendance_daily_source_check check (source in ('derived', 'manual')),
  constraint attendance_daily_worked_minutes_check check (
    worked_minutes is null or worked_minutes >= 0
  ),
  constraint attendance_daily_time_order_check check (
    last_out_at is null or first_in_at is null or last_out_at >= first_in_at
  ),
  constraint attendance_daily_manual_needs_confirm_check check (
    source <> 'manual' or confirmed_by is not null
  )
);

comment on table public.attendance_daily is
  'Derived daily presence: one row per person per date. Derived rows are rebuilt from approved gate events; manual rows need confirmed_by.';

create index if not exists attendance_daily_date_status_idx
  on public.attendance_daily (attendance_date, status);

-- ---------------------------------------------------------------------------
-- 5. attendance_class_records — per student, per slot, per date
-- ---------------------------------------------------------------------------
-- The classroom register a teacher marks. Separate facts from gate attendance:
-- it can express leave/excused and is scoped to a class_subject and period.

create table if not exists public.attendance_class_records (
  id                 uuid primary key default gen_random_uuid(),
  class_subject_id   uuid not null references public.class_subjects (id) on delete restrict,
  timetable_slot_id  uuid references public.timetable_slots (id) on delete set null,
  session_date       date not null default current_date,
  period_no          smallint,
  student_person_id  uuid not null references public.people (id) on delete restrict,
  status             text not null,
  marked_by          uuid not null references public.people (id) on delete restrict,
  marked_at          timestamptz not null default now(),
  remarks            text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint attendance_class_records_status_check check (
    status in ('present', 'absent', 'late', 'leave', 'excused')
  ),
  constraint attendance_class_records_period_check check (
    period_no is null or period_no between 1 and 12
  )
);

comment on table public.attendance_class_records is
  'Per-student class register for one class_subject, date and period. Marked by the assigned teacher or admin/principal.';

create unique index if not exists attendance_class_records_slot_key
  on public.attendance_class_records (
    class_subject_id, session_date, period_no, student_person_id
  ) nulls not distinct;
create index if not exists attendance_class_records_student_date_idx
  on public.attendance_class_records (student_person_id, session_date);
create index if not exists attendance_class_records_subject_date_idx
  on public.attendance_class_records (class_subject_id, session_date);
create index if not exists attendance_class_records_marker_idx
  on public.attendance_class_records (marked_by, marked_at);

-- ---------------------------------------------------------------------------
-- 6. private.rebuild_attendance_daily(person, date)
-- ---------------------------------------------------------------------------
-- The only derivation path. Recomputes one daily row from approved gate events
-- of that calendar day (Asia/Karachi, the phase-1 single-campus default). A row
-- with source = 'manual' is never overwritten: a confirmed manual entry wins.
--
-- Status rule in phase 1: no approved event -> absent; worked_minutes known and
-- below 240 -> half_day; otherwise present. 'late' and 'leave'/'holiday' are set
-- manually until a settings table supplies the grace period and holiday calendar.

create or replace function private.rebuild_attendance_daily(
  p_person_id uuid,
  p_attendance_date date
)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor uuid := private.current_person_id();
  v_first_in timestamptz;
  v_last_out timestamptz;
  v_minutes integer;
  v_status text;
  v_existing_source text;
begin
  if p_person_id is null or p_attendance_date is null then
    raise exception 'person id and attendance date are required' using errcode = '22023';
  end if;

  -- A signed-in person may rebuild their own day; other people's days need
  -- office, security or leadership staff. Server-side callers (no JWT) pass.
  if v_actor is not null
     and p_person_id <> v_actor
     and not private.is_any_role(
       array['admin', 'principal', 'vice_principal', 'coordinator', 'receptionist', 'security']::text[]
     ) then
    raise exception 'only office, security or leadership staff can rebuild another person''s attendance'
      using errcode = '42501';
  end if;

  select min(e.event_at) filter (where e.event_type = 'check_in'),
         max(e.event_at) filter (where e.event_type = 'check_out')
    into v_first_in, v_last_out
  from public.attendance_gate_events e
  where e.person_id = p_person_id
    and e.review_status = 'approved'
    and (e.event_at at time zone 'Asia/Karachi')::date = p_attendance_date;

  if v_first_in is not null and v_last_out is not null and v_last_out >= v_first_in then
    v_minutes := floor(extract(epoch from (v_last_out - v_first_in)) / 60)::integer;
  end if;

  select d.source into v_existing_source
  from public.attendance_daily d
  where d.person_id = p_person_id and d.attendance_date = p_attendance_date;

  if v_existing_source = 'manual' then
    return;
  end if;

  if v_first_in is null then
    if v_existing_source = 'derived' then
      update public.attendance_daily
         set first_in_at = null,
             last_out_at = null,
             worked_minutes = null,
             status = 'absent'
       where person_id = p_person_id
         and attendance_date = p_attendance_date
         and source = 'derived';
    end if;
    return;
  end if;

  v_status := case
    when v_minutes is not null and v_minutes < 240 then 'half_day'
    else 'present'
  end;

  -- The daily-table date window trigger is for client writes; the sanctioned
  -- derivation path is allowed to rebuild older days.
  perform set_config('cms.attendance_rebuild', '1', true);

  insert into public.attendance_daily
    (person_id, attendance_date, first_in_at, last_out_at, worked_minutes, status, source)
  values
    (p_person_id, p_attendance_date, v_first_in, v_last_out, v_minutes, v_status, 'derived')
  on conflict (person_id, attendance_date) do update
    set first_in_at = excluded.first_in_at,
        last_out_at = excluded.last_out_at,
        worked_minutes = excluded.worked_minutes,
        status = excluded.status
    where public.attendance_daily.source = 'derived';
end;
$fn$;

comment on function private.rebuild_attendance_daily(uuid, date) is
  'Recompute one attendance_daily row from approved gate events. Never overwrites a manual row; self or office/security/leadership only.';

revoke all on function private.rebuild_attendance_daily(uuid, date) from public, anon;
grant execute on function private.rebuild_attendance_daily(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Guard triggers
-- ---------------------------------------------------------------------------

-- attendance_daily: a client may write today or yesterday only, so backdated
-- presence cannot be fabricated. The rebuild function sets the internal flag.
-- "Today" is the institution's calendar day (Asia/Karachi, the phase-1
-- single-campus default), not the database server's UTC day, so a rebuild and
-- a manual entry can never disagree about which date they mean.
create or replace function private.fn_check_attendance_date_window()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if current_setting('cms.attendance_rebuild', true) = '1'
     or private.current_person_id() is null then
    return new;
  end if;

  if new.attendance_date > v_today then
    raise exception 'attendance_date cannot be in the future' using errcode = '23514';
  end if;

  if new.attendance_date < v_today - 1 then
    raise exception 'backdated attendance may only be written by private.rebuild_attendance_daily()'
      using errcode = '23514';
  end if;

  return new;
end;
$fn$;

-- Gate events are append-only: only the review columns may change.
create or replace function private.fn_guard_gate_event_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_review_keys text[] := array['review_status', 'reviewed_by', 'reviewed_at'];
begin
  if private.current_person_id() is null then
    return new;
  end if;

  if (to_jsonb(new) - v_review_keys) is distinct from (to_jsonb(old) - v_review_keys) then
    raise exception 'gate events are append-only; only review_status, reviewed_by and reviewed_at may change'
      using errcode = '42501';
  end if;

  return new;
end;
$fn$;

-- Class records: no future dates (institution calendar day), the period comes
-- from the slot, the student must be actively enrolled in that section, and a
-- signed-in marker must be the assigned teacher or admin/principal.
create or replace function private.fn_prepare_class_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor uuid := private.current_person_id();
  v_session_id uuid;
  v_section_id uuid;
  v_slot_period smallint;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if new.session_date > v_today then
    raise exception 'session_date cannot be in the future' using errcode = '23514';
  end if;

  select cs.session_id, cs.section_id
    into v_session_id, v_section_id
  from public.class_subjects cs
  where cs.id = new.class_subject_id;

  if v_session_id is null then
    raise exception 'class_subject % does not exist', new.class_subject_id using errcode = '23503';
  end if;

  if new.timetable_slot_id is not null then
    select t.period_no
      into v_slot_period
    from public.timetable_slots t
    where t.id = new.timetable_slot_id
      and t.class_subject_id = new.class_subject_id;

    if v_slot_period is null then
      raise exception 'timetable slot % does not belong to class_subject %',
        new.timetable_slot_id, new.class_subject_id
        using errcode = '23514';
    end if;

    new.period_no := v_slot_period;
  end if;

  if not exists (
    select 1
    from public.enrollments e
    where e.student_person_id = new.student_person_id
      and e.session_id = v_session_id
      and e.section_id = v_section_id
      and e.status = 'active'
  ) then
    raise exception 'student % is not actively enrolled in this section', new.student_person_id
      using errcode = '23514';
  end if;

  if v_actor is not null then
    if new.marked_by is distinct from v_actor then
      raise exception 'marked_by must be the signed-in person' using errcode = '42501';
    end if;

    if not private.teaches_subject(new.class_subject_id)
       and not private.is_admin_or_principal() then
      raise exception 'only the assigned teacher or admin/principal can mark class attendance'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_check_attendance_date_window() from public, anon, authenticated;
revoke all on function private.fn_guard_gate_event_review() from public, anon, authenticated;
revoke all on function private.fn_prepare_class_record() from public, anon, authenticated;

drop trigger if exists id_cards_set_updated_at on public.id_cards;
create trigger id_cards_set_updated_at
  before update on public.id_cards
  for each row execute function private.set_updated_at();

drop trigger if exists attendance_devices_set_updated_at on public.attendance_devices;
create trigger attendance_devices_set_updated_at
  before update on public.attendance_devices
  for each row execute function private.set_updated_at();

drop trigger if exists attendance_gate_events_guard_review on public.attendance_gate_events;
create trigger attendance_gate_events_guard_review
  before update on public.attendance_gate_events
  for each row execute function private.fn_guard_gate_event_review();

drop trigger if exists attendance_daily_set_updated_at on public.attendance_daily;
create trigger attendance_daily_set_updated_at
  before update on public.attendance_daily
  for each row execute function private.set_updated_at();

drop trigger if exists attendance_daily_check_window on public.attendance_daily;
create trigger attendance_daily_check_window
  before insert or update on public.attendance_daily
  for each row execute function private.fn_check_attendance_date_window();

drop trigger if exists attendance_class_records_set_updated_at on public.attendance_class_records;
create trigger attendance_class_records_set_updated_at
  before update on public.attendance_class_records
  for each row execute function private.set_updated_at();

drop trigger if exists attendance_class_records_prepare on public.attendance_class_records;
create trigger attendance_class_records_prepare
  before insert or update on public.attendance_class_records
  for each row execute function private.fn_prepare_class_record();

drop trigger if exists attendance_class_records_audit on public.attendance_class_records;
create trigger attendance_class_records_audit
  after insert or update or delete on public.attendance_class_records
  for each row execute function private.fn_audit_row();

-- ---------------------------------------------------------------------------
-- 8. Row level security and grants
-- ---------------------------------------------------------------------------
-- Supabase grants ALL on new public tables to anon/authenticated by default.
-- Take it back first, then grant only what a policy also allows.

alter table public.id_cards enable row level security;
alter table public.attendance_devices enable row level security;
alter table public.attendance_gate_events enable row level security;
alter table public.attendance_daily enable row level security;
alter table public.attendance_class_records enable row level security;

revoke all on table public.id_cards from anon, authenticated;
revoke all on table public.attendance_devices from anon, authenticated;
revoke all on table public.attendance_gate_events from anon, authenticated;
revoke all on table public.attendance_daily from anon, authenticated;
revoke all on table public.attendance_class_records from anon, authenticated;

grant select, insert, update on table public.id_cards to authenticated;
grant select, insert, update on table public.attendance_devices to authenticated;
grant select, insert, update on table public.attendance_gate_events to authenticated;
grant select, insert, update on table public.attendance_daily to authenticated;
grant select, insert, update on table public.attendance_class_records to authenticated;
-- No DELETE anywhere: cards are revoked, events are corrected by new rows and
-- attendance is never destroyed.

-- id_cards: self, verified parent, leadership, or gate security.
drop policy if exists id_cards_select on public.id_cards;
create policy id_cards_select on public.id_cards
  for select to authenticated
  using (
    person_id = (select private.current_person_id())
    or (select private.parent_of(person_id))
    or (select private.is_admin_or_principal())
    or (select private.has_role('security'))
  );

drop policy if exists id_cards_insert on public.id_cards;
create policy id_cards_insert on public.id_cards
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'receptionist']::text[])));

drop policy if exists id_cards_update on public.id_cards;
create policy id_cards_update on public.id_cards
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'security']::text[])))
  with check ((select private.is_any_role(array['admin', 'security']::text[])));

-- attendance_devices: admin/security only. No student, parent or teacher access.
drop policy if exists attendance_devices_select on public.attendance_devices;
create policy attendance_devices_select on public.attendance_devices
  for select to authenticated
  using ((select private.is_any_role(array['admin', 'security']::text[])));

drop policy if exists attendance_devices_insert on public.attendance_devices;
create policy attendance_devices_insert on public.attendance_devices
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'security']::text[])));

drop policy if exists attendance_devices_update on public.attendance_devices;
create policy attendance_devices_update on public.attendance_devices
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'security']::text[])))
  with check ((select private.is_any_role(array['admin', 'security']::text[])));

-- gate events: self, verified parent, gate staff and leadership may read.
drop policy if exists attendance_gate_events_select on public.attendance_gate_events;
create policy attendance_gate_events_select on public.attendance_gate_events
  for select to authenticated
  using (
    person_id = (select private.current_person_id())
    or (select private.parent_of(person_id))
    or (select private.is_any_role(array['admin', 'principal', 'vice_principal', 'security']::text[]))
  );

-- Only manual entries are writable by clients, and the recorder is always the
-- signed-in person. QR rows come from private.record_gate_scan() in a later
-- step, so no client can forge a scanner event by policy.
drop policy if exists attendance_gate_events_insert on public.attendance_gate_events;
create policy attendance_gate_events_insert on public.attendance_gate_events
  for insert to authenticated
  with check (
    method = 'manual'
    and recorded_by = (select private.current_person_id())
    and (select private.is_any_role(array['admin', 'security', 'receptionist']::text[]))
  );

drop policy if exists attendance_gate_events_update on public.attendance_gate_events;
create policy attendance_gate_events_update on public.attendance_gate_events
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'security']::text[])))
  with check ((select private.is_any_role(array['admin', 'security']::text[])));

-- attendance_daily: self, verified parent, office/leadership broadly, teachers
-- only for students they teach.
drop policy if exists attendance_daily_select on public.attendance_daily;
create policy attendance_daily_select on public.attendance_daily
  for select to authenticated
  using (
    person_id = (select private.current_person_id())
    or (select private.parent_of(person_id))
    or (select private.teaches_student(person_id))
    or (select private.is_any_role(
      array['admin', 'principal', 'vice_principal', 'coordinator', 'accountant', 'receptionist', 'security']::text[]
    ))
  );

drop policy if exists attendance_daily_insert on public.attendance_daily;
create policy attendance_daily_insert on public.attendance_daily
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'security', 'principal', 'receptionist']::text[])));

drop policy if exists attendance_daily_update on public.attendance_daily;
create policy attendance_daily_update on public.attendance_daily
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'security', 'principal', 'receptionist']::text[])))
  with check ((select private.is_any_role(array['admin', 'security', 'principal', 'receptionist']::text[])));

-- attendance_class_records: the student, their verified parent, the assigned
-- teacher or admin/principal may read.
drop policy if exists attendance_class_records_select on public.attendance_class_records;
create policy attendance_class_records_select on public.attendance_class_records
  for select to authenticated
  using (
    student_person_id = (select private.current_person_id())
    or (select private.parent_of(student_person_id))
    or (select private.teaches_subject(class_subject_id))
    or (select private.is_admin_or_principal())
  );

-- A teacher writes only their own class_subject and only within 7 days of the
-- session date; admin/principal may write any date the trigger allows.
drop policy if exists attendance_class_records_insert on public.attendance_class_records;
create policy attendance_class_records_insert on public.attendance_class_records
  for insert to authenticated
  with check (
    (select private.is_admin_or_principal())
    or (
      session_date >= current_date - 7
      and (select private.teaches_subject(class_subject_id))
    )
  );

drop policy if exists attendance_class_records_update on public.attendance_class_records;
create policy attendance_class_records_update on public.attendance_class_records
  for update to authenticated
  using (
    (select private.is_admin_or_principal())
    or (
      session_date >= current_date - 7
      and (select private.teaches_subject(class_subject_id))
    )
  )
  with check (
    (select private.is_admin_or_principal())
    or (
      session_date >= current_date - 7
      and (select private.teaches_subject(class_subject_id))
    )
  );

commit;
