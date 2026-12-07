# AIOU Coaching Management System

The Coaching Management System (CoMS) is the academy operations workspace deployed from `cms/`. The Vercel project slug remains `aioucoaching` to preserve existing project and domain wiring; the product-facing brand is **AIOU Coaching Management System**.

## Platform architecture

- Frontend: responsive static web app on Vercel.
- Identity: Supabase Auth email/password; no public self-registration.
- Authorization: `profiles`, `people`, `person_roles`, and database RLS.
- Data: dedicated CMS Supabase project `rumigitmputjpemgwpza`.
- Browser config: `supabase-config.js` contains the browser-safe publishable key only.
- Brand asset: `favicon.svg`.

## Super Admin bootstrap (first owner)

1. In the CMS Supabase project, open **Authentication → Users → Add user**.
2. Create the owner's account with the owner's real email, set a strong temporary password, and confirm the account. Do not enable public sign-up.
3. Open **SQL Editor** and run the following after replacing the two placeholder values. This links that existing Auth user to a staff profile and grants the institution-wide `admin` role (the product UI labels this **Super Admin**).

```sql
do $$
declare
  v_email text := lower('OWNER_EMAIL@example.com');
  v_name text := 'OWNER FULL NAME';
  v_uid uuid;
  v_person_id uuid;
begin
  select id into v_uid
  from auth.users
  where lower(email) = v_email and email_confirmed_at is not null;

  if v_uid is null then
    raise exception 'No confirmed Auth user found for %', v_email;
  end if;

  insert into public.profiles (id, email, status)
  select v_uid, v_email, 'active'
  on conflict (id) do update set email = excluded.email, status = 'active';

  select id into v_person_id
  from public.people
  where profile_id = v_uid
  limit 1;

  if v_person_id is null then
    insert into public.people (person_type, profile_id, full_name, email, status)
    values ('staff', v_uid, v_name, v_email, 'active')
    returning id into v_person_id;
  else
    update public.people
    set person_type = 'staff', full_name = v_name, email = v_email, status = 'active'
    where id = v_person_id;
  end if;

  update public.profiles set person_id = v_person_id where id = v_uid;

  if not exists (
    select 1 from public.person_roles
    where person_id = v_person_id
      and role = 'admin'
      and scope_type = 'institution'
      and scope_id is null
      and revoked_at is null
  ) then
    insert into public.person_roles (person_id, role, scope_type, scope_id, granted_by)
    values (v_person_id, 'admin', 'institution', null, v_uid);
  end if;
end $$;
```

4. Sign in at the deployed Management System URL with that Auth email/password. Change the temporary password after first login.
5. Create other staff accounts only through a controlled administrator workflow. Never give staff the Super Admin role unless they own platform-wide responsibility.

**Important:** the database role is named `admin` in the existing schema. The UI may display it as **Super Admin**. This preserves the current RLS role model; do not create a second role name without migrating every dependent policy/helper.

## Current implementation status

- Secure staff sign-in; public self-registration is not provided.
- Overview counts and people directory, subject to RLS.
- Academic, attendance and finance summary panels.
- AIOU transcript extraction preview, student matching, pending review and approval-based academic-record insert workflow.
- The transcript workflow is not a substitute for human verification. OCR quality and authenticated end-to-end access must be tested with real institutional accounts.
- Role provisioning is a one-time Supabase Dashboard + SQL bootstrap as documented above. No password or service-role key is embedded in the frontend.

## LMS student directory (read only)

The **LMS Students** page in the CMS workspace reads the separate student LMS Supabase project (`tjfqkawhojobdartjoki`) so staff can see who is registered on the LMS from inside the management workspace.

- The CMS session belongs to the CMS project, so it cannot read LMS data. The page asks the staff member for their own **LMS** account and signs in through a second Supabase client created only for that tab.
- That LMS session is kept in memory: `persistSession`, `autoRefreshToken` and `detectSessionInUrl` are all disabled, and nothing is written to the CMS database, `localStorage` or `sessionStorage`.
- The full roster is returned only to LMS `admin` / `teacher` accounts because the LMS project's `profiles_read_self_or_admin` policy and the `public.is_admin()` helper are the authorization boundary. A non-staff LMS account sees nothing beyond its own record.
- The page is read only. There is no student edit, invite or delete path from the CMS, and no student record is duplicated into the CMS project.
- If staff need to manage the roster rather than view it, build that inside the LMS project where the matching RLS policies exist; do not widen LMS policies to `anon` to make the CMS read work.

Browser configuration lives in `cms/lms-students-config.js` (publishable key only) and the page logic in `cms/lms-students.js`.

## Deployment

- Vercel project: `aioucoaching`
- Root directory: `cms`
- Git branch used for current preview work: `preview/supabase-project-config`
- Supabase project: `rumigitmputjpemgwpza`

Production domains and the existing project slug are preserved. Preview deployments may require Vercel SSO.


## Phase 2 — coaching batch operations

The dedicated **Coaching Batches** workspace uses the existing `academic_batches` table and its current row-level security policies. Admin, principal and coordinator roles can create and edit batches; receptionist roles can view the directory only. The workspace supports session/status filters, programme/study-group selection, date-range validation, capacity and lifecycle status. It does not delete batches or modify existing student enrolments.

No new production schema migration is required for this phase. The CMS project already contains the required academic sessions, programmes, sections and coaching batch tables. Changes are proposed through a feature branch and must be reviewed before merge.


### Preview write safety

The dedicated batch manager is fail-closed by default. `cms/supabase-config.js` sets `AIOU_CMS_BATCH_WRITES_ENABLED = false`, so the preview remains read-only for batch create/edit while it is connected to the existing CMS Supabase project. Enable this flag only after a separate staging database and role-specific CRUD tests have been configured and approved. Existing database RLS remains mandatory.
