# AIOU CMS web app

Next.js App Router front end for the separate college-management (CMS) product. It reads the `cms` Supabase project; it is not the AIOU student LMS.

## Run locally

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Authentication redirects to `/login`; the portal lives under `/portal`.

Environment variables (keep values in `.env.local`, never in Git):

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Use only the publishable/anon key in this browser-facing app. Never put a service-role key in a `NEXT_PUBLIC_*` variable.

## Checks

```bash
npm run build
npm run lint
```

## Structure

```text
src/app/layout.tsx              metadata + global styles
src/app/login/page.tsx          Supabase sign-in
src/app/portal/layout.tsx       auth check, roles, role-specific navigation
src/app/portal/*/page.tsx       dashboards and records pages
src/components/PortalShell.tsx  responsive sidebar, mobile drawer, sign-out
src/components/PortalHome.tsx   dashboard hero + stat cards
src/components/PageHeader.tsx   records page heading
src/components/*Table.tsx       server-rendered responsive tables
src/app/globals.css             design tokens, shell, tables, auth layout
```

See [docs/APP-ARCHITECTURE.md](../../docs/APP-ARCHITECTURE.md) for the full CMS/LMS architecture and design-system notes.
