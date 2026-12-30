# React Admin Workspace — Phase 5 discovery and preview

**Status:** Discovery preview started; no live CMS data, admin authentication or privileged actions are connected.  
**Branch:** `feat/react-everywhere-foundation`  
**Route:** `/admin`

## Evidence reviewed

- `cms/web/src/app/portal/page.tsx` resolves the signed-in user's active roles through the CMS `profiles` and `person_roles` tables and routes the primary role to its workspace.
- `cms/web/src/app/portal/layout.tsx` defines a dedicated admin navigation with Dashboard, Students, Invoices, Payments and Expenses.
- The same layout defines separate role destinations for admin, principal, vice principal, accountant, teacher, student, parent and staff. Vice principals share the principal navigation.
- CMS middleware and server components use the CMS server-side Supabase client. This product boundary must remain separate from the LMS Supabase project.
- The route map is evidence of navigation, not proof that every page's policy or action is safe. No counts, balances, people records or permission assumptions were copied into the preview.

## Phase 5 preview delivered

- Added a responsive `/admin` React discovery workspace.
- Added Overview, People & roles, Finance & records and Governance sections.
- Documented only the admin routes and role names observed in the current CMS source.
- Kept student and parent roles distinct from staff roles.
- Explicitly gated role assignment/revocation, financial mutations and student record access pending authorization review.
- Added static contract tests for route reachability, source-backed navigation, role separation and absence of live integrations.

## Not implemented

- No CMS or LMS Auth client is instantiated.
- No student/person, invoice, payment or expense records are read.
- No role grants, revocations, permission edits, financial mutations or database writes are available.
- No schema, RLS, middleware, Supabase settings, production deployment or live CMS interface is changed.
- No CMS data is queried through the LMS backend or vice versa.

## Activation gates

1. Read the installed Next.js version's local documentation before any app-specific CMS code change.
2. Review each admin page's server-side authorization and owning CMS project configuration.
3. Verify row-level policies with role-specific positive and negative tests.
4. Test student/parent visibility, staff boundaries and cross-account isolation in a dedicated non-production environment.
5. Preserve invoice/payment/expense audit and approval workflows.
6. Only then connect an injected/server-owned client and expose authorized actions.

Static tests prove only the preview contract; they do not establish live RLS or authorization correctness.
