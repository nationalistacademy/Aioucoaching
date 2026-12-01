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

### Mode banner

One line under the top bar always says which data source is on screen. It cannot be dismissed: the
fee and attendance screens look the same in both modes, so a warning that can be closed is a warning
that gets closed, and real receipts end up typed into a demo workspace.

| State | Banner | Short form in the sidebar |
| --- | --- | --- |
| demo | warn style: *Demo mode* — sample records in this browser only, nothing is sent to a server, link to Settings → Connect a project | `Demo mode · sample data stays in this browser` |
| live, signed in | brand style: *Live data* — changes are saved to `<project host>` as `<email>` | `Live · <project host>` |
| live, not signed in | brand style: *Live mode, not signed in* — `<project host>`, sign in to read or change records | `Not signed in · <project host>` |

The host is the configured project URL with `https://` stripped; in live signed-in mode the email is
the session's, falling back to `the signed-in user`. In `app/css/app.css` the banner is
`.mode-banner` (warn colours, 8px/22px padding) with a `.mode-banner.live` variant, tightens to
8px/16px under 900px, and is hidden entirely in print.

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

## CSV and JSON exports

`app/js/csv.js` is the only writer of downloaded files: `csvText`, `downloadCsv`, `downloadJson`,
`fileStamp` and `slug`. Views build headers and rows; the module handles encoding and the download.

| File | Name | Columns | Rows |
| --- | --- | --- | --- |
| Fees → Invoices CSV | `fees-invoices-YYYY-MM-DD.csv` | Invoice no, Roll no, Student, Issued, Due, Total (PKR), Paid (PKR), Balance (PKR), Status | the invoices currently on screen, so the search box above them filters the file too |
| Fees → Receipts CSV | `fees-receipts-YYYY-MM-DD.csv` | Receipt no, Date, Roll no, Student, Method, Amount (PKR), Allocated (PKR), Status, Note | every receipt the signed-in role can read (`listPayments()`), newest first, not filtered by the invoice search |
| Attendance → Export register CSV | `attendance-<class>-YYYY-MM-DD.csv` | Date, Class, Roll no, Student, Status, Saved | the class and date currently loaded; `Status` is what the dropdowns show, and `Saved` says whether a stored row existed when the class was loaded |
| Attendance → Export summary CSV | `attendance-summary-<class>.csv` | Class, Roll no, Student, Days present, Days recorded, Attendance %, Below 75% | every student in the loaded class, over all saved days |

Shape of the values:

- **Invoices** carry `paid` and `balance` as the screen computes them (invoice total minus its
  allocations) — the balance is never a stored column, so the file cannot disagree with the desk.
- **Receipts** carry `allocated`, the sum of that receipt's `payment_allocations`, so
  `Amount − Allocated` still shows money that has not been applied to an invoice after a part payment.
  The live query embeds `students(roll_no, people(full_name))` and `payment_allocations(allocated_amount)`
  — the same shape the connection self-test probes.
- **Dates** are exported as stored ISO dates (`2026-11-30`), not the screen's `30 Nov 2026` label, so a
  spreadsheet parses them as dates. Receipt dates are the date part of `paid_at`.
- **Amounts** are bare numbers without `Rs` or thousand separators, so they sum.
- **Attendance %** is a rounded integer, and both percentage and the Below-75% flag are empty when no
  day has been recorded yet — an empty cell, not `0%`, which would read as a student who never came.

The register file is a snapshot, not a save: a status changed in the dropdown but not saved is
exported with its new value, so press **Save attendance** first if the file must match the database.

Encoding rules in `csv.js`, because these files are opened in Excel and Google Sheets:

- UTF-8 **with a BOM**, CRLF line ends, one trailing CRLF (BOM so Excel detects the encoding instead
  of mangling Urdu names).
- A cell is quoted only when it contains `"`, `,`, CR, LF, or leading/trailing whitespace; inner quotes
  are doubled.
- **Formula guard**: a cell starting `=`, `+`, `@`, a tab or a CR — or `-` not followed by a number —
  gets a leading apostrophe, so a student name or note cannot become a formula in the office's sheet.
- `null`/`undefined` become an empty cell. The Blob is `text/csv;charset=utf-8` and its object URL is
  revoked a second after the click.
- Nothing is downloaded for an empty result; a toast says why (`Nothing to export — no receipts
  recorded yet.`).

A file lands in the browser's Downloads folder. Nothing is uploaded anywhere, but an export of live
records holds real names, roll numbers and amounts: keep it out of the repository, issues and chat.

The only JSON download in the app is the demo backup below (`downloadJson`); it is indented, newline
terminated and served as `application/json`.

## Demo backup, restore and reset

**Settings → Demo data** (demo mode only; in live mode the card explains that records live in the
project and shows no buttons).

**Download backup** writes `cms-demo-backup-YYYY-MM-DD.json`:

```json
{
  "app": "Coaching Management System",
  "kind": "demo-backup",
  "version": 1,
  "exportedAt": "2026-11-30T09:12:44.101Z",
  "data": { "students": [], "sections": [], "invoices": [], "…": "…" }
}
```

`data` is a deep copy of the seeded workspace with all 18 collections — `programmes`, `sessions`,
`sections`, `subjects`, `feeCategories`, `people`, `students`, `staff`, `enrollments`, `feeStructures`,
`invoices`, `payments`, `allocations`, `attendance`, `exams`, `marks`, `guardians`, `links`. The file
holds **sample records only**: the project URL, anon key, session token, theme and accent are separate
storage keys and are never included.

**Restore from backup** reads one `.json` file (max 5 MB) after a confirmation, then `importDemo()`:

- accepts either the wrapped file above or a bare `data` object;
- every known collection must be an array of plain records, otherwise it throws naming that list;
- a missing optional list becomes `[]`, but `students` and `sections` must both be non-empty, so a
  half-written file cannot empty the workspace;
- all validation happens before anything is written — a rejected file leaves the current data exactly
  as it was, and the message appears in the card's `role="alert"` line;
- on success the toast reports the restored counts (students, classes, invoices, receipts, attendance
  rows, marks) and the app re-renders.

**Reset demo data** re-seeds from the same `seed()` and asks for confirmation first. Restoring and
resetting both replace **every** demo record in this browser and neither can reach a live project.

## One-paste setup: `supabase/setup.sql`

The whole database in one file, in migration order, for a single paste into **Supabase → SQL Editor**.
It is generated — never edit it by hand:

```bash
python3 scripts/build-setup-sql.py            # rebuild after changing a migration
python3 scripts/build-setup-sql.py --check    # CI-style guard: fails when the file is stale
```

| Section | What it covers |
| --- | --- |
| 1/5 `20261028000000_harden_lms_enrollment_and_quiz_writes.sql` | LMS writes kept server-controlled: `public.is_admin()`, quiz attempt/answer write revocation, enrollment grant rules. Touches the `public` schema only, and every block is guarded on its objects — on a project without the old LMS tables (`enrollments`, `quiz_attempts`, `quiz_answers`) those blocks raise a notice and are skipped instead of aborting the paste. |
| 2/5 `20261126115928_phase1_profile_preferences_security_hardening.sql` | `profiles` preference columns, least-privilege grants, question-bank answer-key protection, RLS plan caching, FK indexes. Wrapped in its own `begin … commit`. |
| 3/5 `20261128120000_college_management_core.sql` | the whole `college` schema the app reads: 28 tables, 41 policies, the rule triggers and `college.audit_log`. |
| 4/5 staff role claim | sets `app_metadata.role` (default `admin`) on the auth user whose email you put in `target_email`. While that is `null` the block only raises a notice, so it is safe to paste before the account exists. |
| 5/5 confirmation | read-only counts: college tables, college and public policies, accounts carrying a role. |

What the file deliberately does **not** do, because the SQL Editor cannot: expose the schema
(Settings → API → **Exposed schemas** → add `college`) and create the user (Authentication → Users).
Those stay dashboard steps, below.

Re-running is safe: every statement is additive (`create … if not exists`, `drop policy if exists`),
section 2 rolls back on its own if it fails, and the other sections simply finish what is missing.
Verified in PGlite on a Supabase shim: pasted as shipped it creates 28 tables / 41 policies and
changes no account; with an email filled in, on a re-run, it sets the role on that account only and
leaves other users untouched. `tests/schema/live-shape.test.mjs` runs the shipped file against a
project shaped like the live one (identity/academic tables present, legacy LMS tables absent) — this
is the case that used to fail with `42P01 relation "public.enrollments" does not exist`.

## Supabase setup checklist

1. Paste `supabase/setup.sql` into SQL Editor and run it (one paste, all three migrations in order).
2. Settings → API → **Exposed schemas**: add `college`.
3. Give each staff member `app_metadata.role` (`admin`, `principal`, `coordinator`, `teacher`,
   `accounts`, `student`, `guardian`) — section 4 of `setup.sql` does it for one account; RLS reads it
   from the JWT. Sign out and back in afterwards so the token is reissued.
4. Settings → Auth → Email: confirm-email can stay on for staff; invites work the same way.
5. App → Settings → **Run self-test** to see each table pass or fail.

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
6. **payments + student/allocation embed**, **payment_allocations** — the two reads the receipts
   CSV export depends on, so its path is proven on the first live sign-in.

Failures carry the server's own message plus a hint (schema not exposed → Settings → API → Exposed
schemas; `42P01` → migrations not applied; `42501`/RLS → no policy for that role; 401 → sign in
again). Nothing in the self-test writes, so it is safe to run on a production project.

## First live sign-in: verification checklist

No live project has been run from this workspace yet, so the first sign-in is the real test. Do this
in order and write down each result; the checklist needs no repository change. The project URL and
anon key go into Settings in that browser only — never into a file, commit, issue or chat.

1. **Database side first** — `supabase/setup.sql` pasted and run, `college` added under Settings → API
   → Exposed schemas, `app_metadata.role` set on the staff account, then sign out and back in so the
   token carries the claim.
2. **Connect** — Settings → project URL + anon key. The banner must switch to *Live mode, not signed in*
   with the right host, and the Demo data buttons must disappear.
3. **Sign in** — banner becomes *Live data — … as `<email>`*, the sidebar shows `Live · <host>`, and the
   sign-out button appears.
4. **Self-test** — Settings → Run self-test. Expect **11 of 11** passes. Record any failing row with its
   server message and hint; the two probes on `payments` and `payment_allocations` are the ones that
   prove the receipts export path.
5. **Read sweep** — open each view once: dashboard, admissions, attendance, fees, results, parent portal.
   Each should load without an error toast and show the expected counts.
6. **Exports** — Fees → Invoices CSV and Receipts CSV, then Attendance → both CSVs. Confirm the receipt
   file carries student and roll number, that `Allocated` never exceeds `Amount`, and that the invoice
   file matches the rows on screen.
7. **Negative checks** — sign out and confirm a view refuses to read (401, or the *not signed in* banner
   instead of empty tables); with a role no policy covers, confirm the self-test reports `42501` plus the
   RLS hint rather than a blank pass.
8. **Record it** — date, project, which steps passed, and the exact text of any failure. No keys and no
   student personal data.

A failure at steps 1–4 is a setup problem, not an app bug: the mapping is in *Connection self-test*
above. A failure at step 6 while all 11 probes pass means an export's columns or mapping are wrong, and
the fix belongs in `app/js/views.js` / `app/js/data.js`, not in the schema.

## Verification status

- Demo mode is exercised in the browser preview and the seeded numbers are real values from the seed,
  not placeholders. In that mode the four CSV files were downloaded and read back: BOM bytes
  `239,187,191`, CRLF ends, counts matching the tables, the invoice search narrowing the file, and the
  demo backup/restore round trip (including rejecting a broken file without touching the data).
- The mode banner was checked in demo mode and in live-but-signed-out mode; the live signed-in wording
  is written but has not been seen against a real project.
- **Live mode has not been run against a real project** — no credentials exist in this workspace. The
  REST paths, embeds and column names are written from the migration, but they are unverified against
  a running PostgREST. Treat the first live sign-in as the real test.
- Not deployed anywhere. Blogger cannot host this app; it needs a static host with the project exposed
  (Sites/Cloudflare later, only with the owner's approval).
