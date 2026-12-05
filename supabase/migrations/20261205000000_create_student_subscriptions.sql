-- AIOU Coaching AI: student subscription entitlements.
-- Admin policies reuse public.is_admin(), defined by the earlier LMS security migration.
-- This migration is source-controlled only until explicitly applied by the owner.
-- No payment processing or automatic billing is implemented here.

begin;

create table if not exists public.student_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null default 'free'
    check (plan in ('free', 'premium')),
  status text not null default 'active'
    check (status in ('active', 'pending', 'expired', 'cancelled')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_subscriptions_expiry_after_start
    check (expires_at is null or expires_at > starts_at)
);

comment on table public.student_subscriptions is
  'Current and historical AIOU Coaching student plan entitlements. Payment processing is handled separately.';
comment on column public.student_subscriptions.plan is
  'Entitlement tier. Missing active row means the student receives the Free tier.';
comment on column public.student_subscriptions.expires_at is
  'Optional end time. Premium access must be denied when this timestamp is reached, even if status remains active.';

create index if not exists student_subscriptions_user_id_idx
  on public.student_subscriptions (user_id);

-- Keep subscription history, but allow at most one active entitlement per student.
create unique index if not exists student_subscriptions_one_active_per_user_idx
  on public.student_subscriptions (user_id)
  where status = 'active';

alter table public.student_subscriptions enable row level security;

-- Explicit grants are required for new public-schema tables to be reachable
-- through Supabase's Data API. RLS below still decides which rows/actions apply.
revoke all on table public.student_subscriptions from public, anon, authenticated;
grant select, insert, update on table public.student_subscriptions to authenticated;
grant all on table public.student_subscriptions to service_role;

drop policy if exists student_subscriptions_read_own_or_admin
  on public.student_subscriptions;
create policy student_subscriptions_read_own_or_admin
  on public.student_subscriptions
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
  );

drop policy if exists student_subscriptions_admin_insert
  on public.student_subscriptions;
create policy student_subscriptions_admin_insert
  on public.student_subscriptions
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists student_subscriptions_admin_update
  on public.student_subscriptions;
create policy student_subscriptions_admin_update
  on public.student_subscriptions
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

commit;
