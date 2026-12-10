# Free CMS local staging environment

This guide creates an isolated, free local test environment for the Coaching Management System (CMS). It does not create a paid hosted project and does not write application data to the live CMS database.

## Important repository separation

There are two Supabase projects in this repository:

- CMS project: `rumigitmputjpemgwpza` (Postgres 17.12).
- LMS project: `ktmeipbspavgvgecqzwg` (canonical as of 2026-12-06; legacy `tjfqkawhojobdartjoki` is no longer used).

The root `supabase/migrations/` directory currently contains two LMS migrations. **Do not use those files as the CMS schema or run them as a CMS baseline.** The CMS project has its own remote migration history, and its complete schema is not yet represented in the repository.

The CMS local CLI project will live under `cms/supabase/`, separate from the root LMS files.

## What this environment will and will not contain

- Local Supabase services: Postgres, Auth, Studio and local API.
- A schema-only baseline exported from the CMS project.
- No production learner records, real names, phone numbers, CNICs, passwords or uploaded files.
- Fake local accounts and test records will be added in a later step after the baseline has been checked.
- The local CMS page uses a separate generated config file that points to localhost. The existing `cms/supabase-config.js` remains unchanged and continues to point to the configured hosted CMS project.

The schema export made with `supabase db dump` is schema-only by default and excludes Supabase-managed `auth` and `storage` schemas. Local Supabase supplies its own Auth and Storage services. Any custom triggers or policies specifically attached to managed schemas must be reviewed separately before claiming full parity.

## Requirements (free)

1. A Linux-compatible Docker runtime (Docker Engine/Desktop or Podman).
2. Supabase CLI **3.5.0 or later**. The hosted CMS database is Postgres 17.12; CLI 3.5.0 removed Postgres 14 support.
3. Git and Python 3.
4. Enough disk space for container images and a local database. Supabase recommends at least 7 GB RAM for the full local stack.

Use the official installation instructions:
- Supabase CLI for Linux: https://supabase.com/docs/guides/local-development/cli/getting-started
- Local development: https://supabase.com/docs/guides/local-development
- Docker and native runtimes: https://supabase.com/docs/guides/local-development/docker-and-native-runtimes

## Step 1 — initialize a separate CMS CLI project

From the repository root:

```bash
cd cms
supabase --version
```

Confirm the CLI is 3.5.0 or later. If `cms/supabase/config.toml` or `cms/supabase/config.jsonc` does not exist yet, initialize it:

```bash
supabase init
```

Do not run `supabase init` in the repository root: that directory already contains the separate LMS migration folder.

## Step 2 — authenticate and export the CMS schema only

Sign in to the CLI and link this local CMS folder to the CMS project:

```bash
supabase login
supabase link --project-ref rumigitmputjpemgwpza
```

The link step stores local CLI project metadata. It does not change the hosted schema.

Export a schema-only SQL file:

```bash
supabase db dump --remote -f /tmp/aiou-cms-schema.sql
```

This command reads the linked remote database and writes the dump to your computer. By default, it does not export table data or custom roles. It excludes Supabase-managed schemas such as `auth` and `storage`. Do not add `--data-only`, and do not export real student records for this test environment.

**Do not use** `supabase db pull`, `supabase db push`, `supabase migration repair`, or any remote reset command for this initial setup. We are deliberately using a schema dump so the remote migration history is not changed as part of preparing local tests.

## Step 3 — create and review a CMS baseline migration

Still inside `cms/`, create the migration using the CLI:

```bash
supabase migration new cms_schema_baseline
```

Find the newly created file:

```bash
ls -t supabase/migrations/*_cms_schema_baseline.sql | head -n 1
```

Copy the schema dump into that newly created file (replace the example path with the filename printed above):

```bash
cp /tmp/aiou-cms-schema.sql supabase/migrations/TIMESTAMP_cms_schema_baseline.sql
```

Before applying it locally, review the SQL. It should contain schema definitions, policies, functions and grants—not learner rows or personal data. Do not commit the baseline until it has been reviewed and a clean local reset succeeds.

## Step 4 — start and initialize the local database

From `cms/`:

```bash
supabase start
supabase status
supabase db reset --local
```

The reset is explicitly local. It recreates the local database from the migrations in `cms/supabase/migrations/`; it does not reset the hosted CMS project. If the reset fails, stop and review the first SQL error rather than trying remote commands.

Open local Supabase Studio at:

```
http://127.0.0.1:54323
```

The local API normally runs at `http://127.0.0.1:54321`. Copy the local `anon key` shown by `supabase status`; never use the hosted project's key in the local config.

## Step 5 — prepare the local CMS page

Return to the repository root and run:

```bash
bash scripts/prepare-cms-local.sh
```

This creates two ignored local-only files:

- `cms/index.local.html`
- `cms/supabase-config.local.js`

Open `cms/supabase-config.local.js` and replace the placeholder with the local anon key from `supabase status`. Keep the URL set to `http://127.0.0.1:54321`.

The local config enables the batch editor only for this local page. The hosted `cms/supabase-config.js` stays fail-closed for batch writes.

Serve the repository root:

```bash
python3 -m http.server 8000
```

Then open:

```
http://127.0.0.1:8000/cms/index.local.html
```

Sign-in and database operations from this page should go only to localhost. Confirm the browser's Network panel shows requests to `127.0.0.1:54321` before creating any test records.

## Step 6 — local test identities

Create only fake local accounts in local Studio → Authentication → Users. Use reserved `.test` email addresses, for example:

- `cms-admin@example.test`
- `cms-principal@example.test`
- `cms-coordinator@example.test`
- `cms-reception@example.test`
- `cms-tutor@example.test`
- `cms-student@example.test`

Do not use real learner names, AIOU registration numbers, CNICs, phone numbers or passwords. The next implementation step will prepare deterministic fake profiles and role grants after checking the exact schema and required columns. Do not copy the first-owner SQL from `cms/README.md` unchanged: that example is for a real hosted owner account, not local test seeding.

## Safety checks before testing

- [ ] Local Studio opens on `127.0.0.1:54323`.
- [ ] `supabase status` shows the local API URL and local anon key.
- [ ] `cms/index.local.html` is being used—not the hosted preview.
- [ ] Browser requests go to `127.0.0.1:54321`.
- [ ] No real student records or secrets were imported.
- [ ] `cms/supabase-config.js` still points to the hosted project and keeps batch writes disabled.
- [ ] The CMS schema baseline resets successfully using `supabase db reset --local`.

## Stop and cleanup

Stop local services when finished:

```bash
cd cms
supabase stop
```

The generated local config and local HTML copy are ignored by Git. Do not commit them. Never expose the local Supabase stack to the public internet; it uses development credentials and is not production-hardened.

## Current limitation

This is a local test environment, not a separate hosted Supabase staging project. Supabase hosted preview branches are disabled for this project, and no new paid or hosted resource is being created. The CMS local schema baseline must be exported and reviewed on the developer's machine before role-wise CRUD tests can begin.

## Important — Vercel preview is not local staging

Opening a GitHub pull request automatically creates a Vercel Preview deployment. That preview still loads the normal `cms/supabase-config.js`, which points to the hosted CMS Supabase project. The batch editor remains disabled there, but older CMS modules may still have write actions. **Do not test admissions, tutor assignments, attendance, marks or any other write workflow on the Vercel preview.** Use only `cms/index.local.html` on localhost for data-changing tests.
