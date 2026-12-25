# AIOU Coaching — shared React UI contract

This contract applies to the public React site, student LMS, tutor workspace, admin workspace, study tools and CMS-facing UI.

## Technology

- React with reusable function components.
- HTML5 semantic landmarks and native form controls.
- CSS3 custom properties, grid, flexbox, logical properties and media queries.
- Existing Next.js React app remains the CMS/ERP application until a separately reviewed consolidation decision.
- Keep framework-specific dependencies inside the app that uses them; do not make the static root site depend on CMS runtime packages.

## Brand tokens

| Token | Value | Use |
|---|---|---|
| Brand orange | `#F67938` | Primary actions and active states |
| Brand orange hover | `#F46013` | Hover/pressed action |
| Ink | `#171615` | Main dark text/surfaces |
| Paper | `#F7F6F4` | Light page background |
| Surface | `#FFFFFF` | Cards and panels |
| Border | `#E8E4E0` | Dividers and control borders |

Use accessible contrast; never use colour as the only status signal. Dark mode must use a deliberate token set rather than CSS filter inversion.

## Layout principles

- Student screens prioritize learning content and next actions over analytics decoration.
- Tutor screens prioritize assigned cohorts, course work and pending reviews.
- Admin screens prioritize operational overview, permissions and audit visibility.
- Public screens prioritize clear information architecture, search, trust, useful learning resources and fast navigation.
- CMS screens preserve existing role-specific navigation and separate data ownership.
- Desktop sidebar becomes a keyboard-accessible mobile drawer; content remains usable at 320px.
- Avoid horizontal scrolling except for explicitly labelled wide data tables.

## Component conventions

- Shared: AppShell, SkipLink, Header, Sidebar/Drawer, Breadcrumbs, PageHeader, Card, StatCard, DataTable, EmptyState, ErrorState, LoadingSkeleton, ConfirmDialog, Toast, FormField, SearchField and ThemeToggle.
- Feature components own their data fetching and business rules through explicit adapters.
- Keep UI components free of hard-coded Supabase project URLs, secrets and privileged logic.
- Prefer server components for server-owned data in Next.js; use client components only for interaction that requires them.
- Every interactive control must have a real action, label, focus style and disabled/loading state.

## Internationalization

- English and Urdu copy must support mixed-script content.
- Use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`) rather than left/right assumptions.
- Apply `dir="rtl"` to Urdu content regions, not indiscriminately to the whole application.
- Keep numbers, dates, course codes and URLs legible in mixed-direction text.

## Motion and accessibility

- Respect `prefers-reduced-motion: reduce`.
- Do not animate layout continuously or use motion as the only feedback.
- Provide visible focus, skip navigation, descriptive page titles, form error association and status announcements.
- Use native buttons/links; avoid clickable generic containers.
- Keep touch targets comfortable and maintain contrast in both themes.

## Data and security

- UI role checks are convenience only; backend RLS and trusted server checks decide access.
- Student data is scoped to the authenticated student and authorized staff relationships.
- LMS and CMS clients use their own environment configuration and publishable keys.
- No service-role key, database password, OAuth secret or private student data in browser bundles, logs, fixtures or screenshots.
- Do not cache authenticated pages or private records in the public service worker.
