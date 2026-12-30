-- PROPOSAL ONLY — do not apply to production.
-- Intended for a reviewed Supabase staging branch after schema/access review.
-- Uses a private durable table and public RPC functions restricted to service_role.
-- Atomic claim uses FOR UPDATE SKIP LOCKED plus a per-claim lease token.

begin;

create schema if not exists private;

create table if not exists private.social_autopilot_control (
  singleton boolean primary key default true check (singleton),
  paused boolean not null default true,
  pause_reason text,
  publishing_enabled boolean not null default false,
  brand_identity_verified boolean not null default false,
  account_identity_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into private.social_autopilot_control (singleton)
values (true)
on conflict (singleton) do nothing;

create table if not exists private.social_autopilot_jobs (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  platform text not null check (platform in ('facebook', 'tiktok', 'pinterest', 'gbp')),
  scheduled_at timestamptz not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  status text not null default 'queued'
    check (status in ('queued', 'processing', 'published', 'failed', 'cancelled')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts between 1 and 10),
  next_attempt_at timestamptz not null,
  lease_until timestamptz,
  lease_token uuid,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint social_autopilot_processing_lease_check
    check ((status = 'processing' and lease_until is not null and lease_token is not null)
       or (status <> 'processing' and lease_until is null and lease_token is null))
);

create index if not exists social_autopilot_jobs_due_idx
  on private.social_autopilot_jobs (next_attempt_at, scheduled_at)
  where status = 'queued';
create index if not exists social_autopilot_jobs_lease_idx
  on private.social_autopilot_jobs (lease_until)
  where status = 'processing';

alter table private.social_autopilot_control enable row level security;
alter table private.social_autopilot_jobs enable row level security;
-- Do not revoke schema-level access from existing application roles: other LMS
-- policies may already call private helper functions. Only this queue's tables
-- remain inaccessible to public/anon/authenticated via table grants and RLS.
grant usage on schema private to service_role;
revoke all on table private.social_autopilot_control, private.social_autopilot_jobs
  from public, anon, authenticated;
grant select, insert, update on table private.social_autopilot_control to service_role;
grant select, insert, update on table private.social_autopilot_jobs to service_role;
grant usage, select on all sequences in schema private to service_role;

create or replace function public.social_autopilot_enqueue(
  p_platform text, p_idempotency_key text, p_scheduled_at timestamptz, p_payload jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_job private.social_autopilot_jobs%rowtype;
begin
  if p_platform not in ('facebook', 'tiktok', 'pinterest', 'gbp') then
    raise exception 'Unsupported social platform' using errcode = '22023';
  end if;
  if nullif(btrim(p_idempotency_key), '') is null or p_scheduled_at is null
     or p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid queue job input' using errcode = '22023';
  end if;

  insert into private.social_autopilot_jobs
    (platform, idempotency_key, scheduled_at, payload, next_attempt_at)
  values
    (p_platform, p_idempotency_key, p_scheduled_at, p_payload, p_scheduled_at)
  on conflict (idempotency_key) do nothing
  returning * into v_job;

  if not found then
    select * into v_job from private.social_autopilot_jobs
    where idempotency_key = p_idempotency_key;
    return jsonb_build_object('duplicate', true, 'job', to_jsonb(v_job));
  end if;
  return jsonb_build_object('duplicate', false, 'job', to_jsonb(v_job));
end;
$$;

create or replace function public.social_autopilot_claim_due(p_limit integer default 10)
returns setof jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_control private.social_autopilot_control%rowtype;
begin
  if p_limit < 1 or p_limit > 100 then
    raise exception 'p_limit must be between 1 and 100' using errcode = '22023';
  end if;

  select * into v_control
  from private.social_autopilot_control
  where singleton = true
  for share;

  if not found or v_control.paused or not v_control.publishing_enabled
     or not v_control.brand_identity_verified or not v_control.account_identity_verified then
    return;
  end if;

  -- Recover jobs abandoned by a crashed worker. The attempt ceiling still applies.
  update private.social_autopilot_jobs
  set status = case when attempts >= max_attempts then 'failed' else 'queued' end,
      next_attempt_at = case when attempts >= max_attempts then next_attempt_at else now() end,
      lease_until = null, lease_token = null,
      last_error = coalesce(last_error, 'Worker lease expired; job returned to queue.'),
      updated_at = now()
  where status = 'processing' and lease_until <= now();

  return query
  with candidates as (
    select id
    from private.social_autopilot_jobs
    where status = 'queued' and next_attempt_at <= now()
    order by next_attempt_at, scheduled_at, created_at
    limit p_limit
    for update skip locked
  ), claimed as (
    update private.social_autopilot_jobs q
    set status = 'processing',
        attempts = q.attempts + 1,
        lease_until = now() + interval '5 minutes',
        lease_token = gen_random_uuid(),
        updated_at = now()
    from candidates c
    where q.id = c.id
    returning q.*
  )
  select to_jsonb(claimed) from claimed;
end;
$$;

create or replace function public.social_autopilot_mark_published(p_job_id uuid, p_lease_token uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_job private.social_autopilot_jobs%rowtype;
begin
  update private.social_autopilot_jobs
  set status = 'published', published_at = now(), updated_at = now(),
      lease_until = null, lease_token = null, last_error = null
  where id = p_job_id and status = 'processing' and lease_token = p_lease_token
  returning * into v_job;
  if not found then raise exception 'Queue lease is stale or job is not processing' using errcode = '40001'; end if;
  return to_jsonb(v_job);
end;
$$;

create or replace function public.social_autopilot_mark_failure(
  p_job_id uuid, p_lease_token uuid, p_error text
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_job private.social_autopilot_jobs%rowtype;
begin
  update private.social_autopilot_jobs
  set status = case when attempts >= max_attempts then 'failed' else 'queued' end,
      next_attempt_at = case
        when attempts >= max_attempts then next_attempt_at
        else now() + make_interval(secs => least(3600, (60 * power(2, greatest(attempts - 1, 0)))::integer))
      end,
      lease_until = null, lease_token = null,
      last_error = left(coalesce(p_error, 'Unknown publishing error'), 1000),
      updated_at = now()
  where id = p_job_id and status = 'processing' and lease_token = p_lease_token
  returning * into v_job;
  if not found then raise exception 'Queue lease is stale or job is not processing' using errcode = '40001'; end if;
  return to_jsonb(v_job);
end;
$$;

create or replace function public.social_autopilot_manual_retry(p_job_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_job private.social_autopilot_jobs%rowtype;
begin
  update private.social_autopilot_jobs
  set status = 'queued', attempts = 0, next_attempt_at = now(),
      lease_until = null, lease_token = null, last_error = null, updated_at = now()
  where id = p_job_id and status in ('failed', 'cancelled')
  returning * into v_job;
  if not found then raise exception 'Only failed or cancelled jobs can be retried' using errcode = '22023'; end if;
  return to_jsonb(v_job);
end;
$$;

create or replace function public.social_autopilot_cancel(p_job_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_job private.social_autopilot_jobs%rowtype;
begin
  update private.social_autopilot_jobs
  set status = 'cancelled', updated_at = now()
  where id = p_job_id and status = 'queued'
  returning * into v_job;
  if not found then raise exception 'Only queued jobs can be cancelled' using errcode = '22023'; end if;
  return to_jsonb(v_job);
end;
$$;

create or replace function public.social_autopilot_emergency_pause(p_reason text default 'Emergency pause enabled')
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_control private.social_autopilot_control%rowtype;
begin
  update private.social_autopilot_control
  set paused = true, pause_reason = left(coalesce(p_reason, 'Emergency pause enabled'), 300), updated_at = now()
  where singleton = true
  returning * into v_control;
  return to_jsonb(v_control);
end;
$$;

create or replace function public.social_autopilot_resume(p_explicitly_authorized boolean default false)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_control private.social_autopilot_control%rowtype;
begin
  if p_explicitly_authorized is distinct from true then
    raise exception 'Explicit authorization is required to resume' using errcode = '42501';
  end if;
  update private.social_autopilot_control
  set paused = false, pause_reason = null, updated_at = now()
  where singleton = true
  returning * into v_control;
  return to_jsonb(v_control);
end;
$$;

create or replace function public.social_autopilot_get_control_state()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select to_jsonb(c) from private.social_autopilot_control c where singleton = true;
$$;

create or replace function public.social_autopilot_list(p_status text default null, p_limit integer default 100)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_jobs jsonb;
begin
  if p_limit < 1 or p_limit > 500 then raise exception 'p_limit must be between 1 and 500' using errcode = '22023'; end if;
  if p_status is not null and p_status not in ('queued', 'processing', 'published', 'failed', 'cancelled') then
    raise exception 'Invalid queue status' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(to_jsonb(j) order by j.scheduled_at, j.created_at), '[]'::jsonb)
  into v_jobs
  from (
    select * from private.social_autopilot_jobs
    where p_status is null or status = p_status
    order by scheduled_at, created_at
    limit p_limit
  ) j;
  return v_jobs;
end;
$$;

revoke all on function public.social_autopilot_enqueue(text, text, timestamptz, jsonb) from public, anon, authenticated;
revoke all on function public.social_autopilot_claim_due(integer) from public, anon, authenticated;
revoke all on function public.social_autopilot_mark_published(uuid, uuid) from public, anon, authenticated;
revoke all on function public.social_autopilot_mark_failure(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.social_autopilot_manual_retry(uuid) from public, anon, authenticated;
revoke all on function public.social_autopilot_cancel(uuid) from public, anon, authenticated;
revoke all on function public.social_autopilot_emergency_pause(text) from public, anon, authenticated;
revoke all on function public.social_autopilot_resume(boolean) from public, anon, authenticated;
revoke all on function public.social_autopilot_get_control_state() from public, anon, authenticated;
revoke all on function public.social_autopilot_list(text, integer) from public, anon, authenticated;

grant execute on function public.social_autopilot_enqueue(text, text, timestamptz, jsonb) to service_role;
grant execute on function public.social_autopilot_claim_due(integer) to service_role;
grant execute on function public.social_autopilot_mark_published(uuid, uuid) to service_role;
grant execute on function public.social_autopilot_mark_failure(uuid, uuid, text) to service_role;
grant execute on function public.social_autopilot_manual_retry(uuid) to service_role;
grant execute on function public.social_autopilot_cancel(uuid) to service_role;
grant execute on function public.social_autopilot_emergency_pause(text) to service_role;
grant execute on function public.social_autopilot_resume(boolean) to service_role;
grant execute on function public.social_autopilot_get_control_state() to service_role;
grant execute on function public.social_autopilot_list(text, integer) to service_role;

commit;
