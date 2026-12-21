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
- Management modules for **courses** (academic setup, offerings, timetable), **students** (admissions, enrolment, directory), **tutors** (staff records and roles, tutor workspace), **results** (syllabus, assignments, exams, marks approval, result cards) and **documents & resources** (`cms/documents.js` panel plus prepared migration `cms/supabase/migrations/20261220000000_documents.sql`, not yet applied).
- **SEO Content Schedule** panel (`cms/content.js`) reads `cms/content-schedule.json`, a read-only snapshot written by `automation/content/pipeline.js`.
- The Next.js staff portal exposes Courses, Tutors, Results and Documents pages for admin and principal roles.
- The documents migration is prepared only and has **not** been applied to the live project. The throwaway local PostgreSQL 16.2 harness (`bash cms/supabase/tests/documents_rls.sh`) runs 72 checks and all pass. It covers all seven roles (admin, principal, teacher, coordinator, student, parent, anonymous), Publish/Archive/Re-publish audit evidence, rollback and re-apply. The shared UPDATE `before`-snapshot defect is fixed by the prepared, unapplied migration `cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql`; publish/archive remain `action = 'update'` with correct before/after statuses. Evidence: `cms/supabase/tests/documents_rls_evidence.md`. Staging and live verification with real staff accounts are still pending. Deletion is refused for all client roles (including Admin and Principal); the archival workflow and pending owner decisions are documented in `cms/DOCUMENTS-RETENTION.md`. Staging and live verification with real staff accounts are still pending. Apply it as a separate approved step; until then the Documents panel shows a clear pending message and the Next.js page reports that the table is not present.
- AIOU transcript extraction preview, student matching, pending review and approval-based academic-record insert workflow.
- The transcript workflow is not a substitute for human verification. OCR quality and authenticated end-to-end access must be tested with real institutional accounts.
- Role provisioning is a one-time Supabase Dashboard + SQL bootstrap as documented above. No password or service-role key is embedded in the frontend.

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
