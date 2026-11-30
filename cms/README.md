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

## Linked LMS student identity (source-only Phase 1)

The existing CMS staff workspace now has a role-gated link at `student-linking.html`. Super Admin/receptionist users can issue a single-use code for an existing active CMS student record. The student redeems it from the existing LMS account at `../lms/link-cms-student.html`.

The CMS-only SQL source is [20261130150000_student_identity_link.sql](../supabase/cms-migrations/20261130150000_student_identity_link.sql); the Edge Function source is [student-identity-link](../supabase/cms-functions/student-identity-link/index.ts). Neither has been applied/deployed. The function must be deployed with `verify_jwt=false` because it manually validates CMS staff tokens and LMS student tokens against their respective Auth issuers. Configure its environment variables (including the server-only LMS secret-key JSON) and exact CORS origins only after a separately approved deployment plan.

The bridge fails closed unless the LMS email is verified and matches the existing CMS student's email and latest active roll number. Codes are stored as hashes, expire after seven days, and are single-use. The CMS private tables/RPCs are service-role-only. This identity mapping is the first integration slice; a scoped read-only CMS student-data endpoint is still required before the CMS student portal's profile, timetable and approved academic records can appear in the LMS dashboard.

**Current data note:** the last read-only inspection found no CMS student rows/enrollments to issue codes for yet (the existing `people` records were staff). The page therefore remains empty until legitimate CMS student records exist. Do not create dummy production student data for testing.

## Deployment

- Vercel project: `aioucoaching`
- Root directory: `cms`
- Git branch used for current preview work: `preview/supabase-project-config`
- Supabase project: `rumigitmputjpemgwpza`

Production domains and the existing project slug are preserved. Preview deployments may require Vercel SSO.
