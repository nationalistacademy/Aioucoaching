-- Public announcements shared from CMS to the separate LMS project.
-- Apply only after reviewing this migration in the CMS Supabase project.
create table if not exists public.public_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 3 and 160),
  summary text check (summary is null or length(summary) <= 320),
  body text not null check (length(btrim(body)) between 3 and 10000),
  category text not null default 'general'
    check (category in ('general','academic','assignment','exam','workshop','event','system')),
  severity text not null default 'info'
    check (severity in ('info','success','warning','urgent')),
  action_url text
    check (action_url is null or action_url ~ '^(/[^/]|https://)'),
  is_published boolean not null default false,
  published_at timestamptz,
  expires_at timestamptz,
  created_by uuid not null references public.people(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_announcements_expiry_after_publish
    check (expires_at is null or published_at is null or expires_at > published_at),
  constraint public_announcements_publish_timestamp_required
    check (not is_published or published_at is not null)
);

create index if not exists public_announcements_published_feed_idx
  on public.public_announcements (published_at desc)
  where is_published = true;

alter table public.public_announcements enable row level security;

drop policy if exists public_announcements_read_published on public.public_announcements;
create policy public_announcements_read_published
  on public.public_announcements
  for select
  to anon, authenticated
  using (
    is_published = true
    and published_at is not null
    and published_at <= now()
    and (expires_at is null or expires_at > now())
  );

drop policy if exists public_announcements_admin_read on public.public_announcements;
create policy public_announcements_admin_read
  on public.public_announcements
  for select
  to authenticated
  using (private.is_any_role(array['admin','principal']));

drop policy if exists public_announcements_admin_insert on public.public_announcements;
create policy public_announcements_admin_insert
  on public.public_announcements
  for insert
  to authenticated
  with check (
    created_by = (select private.current_person_id())
    and private.is_any_role(array['admin','principal'])
  );

drop policy if exists public_announcements_admin_update on public.public_announcements;
create policy public_announcements_admin_update
  on public.public_announcements
  for update
  to authenticated
  using (private.is_any_role(array['admin','principal']))
  with check (private.is_any_role(array['admin','principal']));

-- Keep the public Data API surface limited to announcement content and display metadata.
revoke all on public.public_announcements from anon, authenticated;
grant select (
  id, title, summary, body, category, severity, action_url,
  is_published, published_at, expires_at, created_at, updated_at
) on public.public_announcements to anon, authenticated;
grant insert (
  title, summary, body, category, severity, action_url,
  is_published, published_at, expires_at, created_by, updated_at
) on public.public_announcements to authenticated;
grant update (
  title, summary, body, category, severity, action_url,
  is_published, published_at, expires_at, updated_at
) on public.public_announcements to authenticated;
