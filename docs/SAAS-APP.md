# College workspace (`app/`)

The modules the [blueprint](../blueprint.html) left open. The data layer and the rules already exist
in `supabase/migrations/20261128120000_college_management_core.sql`; this folder is the UI on top of
them, so **no new schema is introduced**.

## Run it

No build step and no dependencies:

```bash
python3 -m http.server 4173 --directory app
# open http://127.0.0.1:4173
```

Any static file server works. In Cloud/remote setups bind to `0.0.0.0`.

## Two modes

| Mode | What it does | Needs |
| --- | --- | --- |
| **demo** (default) | Seeds a nine-student college into `localStorage`: 3 classes, invoices, payments, attendance and two exams. Every module is clickable. | nothing |
| **live** | Reads and writes your Supabase project through PostgREST (`Accept-Profile: college`), signs in with Supabase Auth. | project URL + anon key, migrations applied, `college` schema exposed |

Switch modes in **Settings**. The project URL and anon key are stored in this browser only and are
never committed. The anon key is a public client key; RLS does the enforcing. A service-role key must
never be used here.

## Modules

| View | Tables it touches | Gate |
| --- | --- | --- |
| Dashboard | `students`, `invoices`, `payment_allocations`, `class_attendance` | any signed-in role |
| Admissions | `people`, `students`, `class_enrollments`, `class_sections` | admin, principal, coordinator |
| Attendance | `class_attendance` (one row per student/class/date/period) | any staff role |
| Fees desk | `invoices`, `payments`, `payment_allocations` | admin, principal, accounts |
| Results | `exams`, `marks` | teaching roles |
| Parent portal | `students`, `class_attendance`, `invoices`, `marks` | guardian/student read |

The UI gates are convenience, not security: every table is protected by the schema's RLS policies, and
`app_metadata.role` in the JWT is what they read. A role hidden in the UI is still refused by the
database.

## What the screens encode

- **Attendance**: one row per student per class per day (period 0). Saving uses an upsert on
  `(student_id, class_section_id, attendance_date, period)`, so re-saving a day corrects it instead of
  duplicating it.
- **Fees**: a balance is never stored. It is the invoice total minus its payment allocations, exactly
  like the schema's triggers assume. A payment is capped at the invoice balance in the UI, and the
  database rejects overallocation regardless.
- **Results**: published marks are immutable, so inputs for published rows are disabled. The approval
  flow shown on that page is the schema's `academic_submissions` / `content_hash` gate, not a screen
  convention.
- **Parent portal**: shows only published marks and the child's own attendance and invoices — the same
  shape the guardian policies allow.

## Supabase setup checklist

1. Apply the migrations in `supabase/migrations/` in filename order.
2. Settings → API → **Exposed schemas**: add `college`.
3. Give each staff member `app_metadata.role` (`admin`, `principal`, `coordinator`, `teacher`,
   `accounts`, `student`, `guardian`). RLS reads it from the JWT.
4. Settings → Auth → Email: confirm-email can stay on for staff; invites work the same way.

## Connection self-test

Settings → **Connection self-test** runs read-only probes against the connected project and shows a
pass/fail row per check:

1. **Auth session** — the token works, and which email it belongs to.
2. **app_metadata.role** — the role claim the RLS policies read; fails loudly when it is unset.
3. **programmes**, **academic_sessions**, **class_sections + programme embed**, **subjects**,
   **exams + subject embed** — one small select each, so a missing table, an unexposed schema or a
   broken embed is visible per table.
4. **students (count)** — exact count via `Prefer: count=exact` and `Content-Range`.
5. **invoices + student embed** — the deepest join the fees screen uses.

Failures carry the server's own message plus a hint (schema not exposed → Settings → API → Exposed
schemas; `42P01` → migrations not applied; `42501`/RLS → no policy for that role; 401 → sign in
again). Nothing in the self-test writes, so it is safe to run on a production project.

## Verification status

- Demo mode is exercised in the browser preview and the seeded numbers are real values from the seed,
  not placeholders.
- **Live mode has not been run against a real project** — no credentials exist in this workspace. The
  REST paths, embeds and column names are written from the migration, but they are unverified against
  a running PostgREST. Treat the first live sign-in as the real test.
- Not deployed anywhere. Blogger cannot host this app; it needs a static host with the project exposed
  (Sites/Cloudflare later, only with the owner's approval).
