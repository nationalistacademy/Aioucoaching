# AIOU Coaching Management System (CoMS)

**Purpose:** Product design reference for AIOU Coaching's academy operations workspace. The current application source is in [`cms/`](../../cms/README.md); this folder records the broader workflow and data-model design.

## Current implementation boundary

- Product brand: **AIOU Coaching Management System (CoMS)**.
- Frontend: [`cms/`](../../cms/README.md), deployed separately from the Blogger site.
- Data/auth: the dedicated CMS Supabase project documented in `cms/README.md`.
- These documents are design/reference material, not proof that every described feature is implemented.
- The SQL files supplied in the uploaded package were reviewed but **not added as migrations**. They define a separate `coaching` schema and proposed `coaching_admin` role model which have not been reconciled with the current CMS database. Do not execute them against the existing CMS Supabase project.

## Documents

1. [Blueprint](BLUEPRINT.md) — workflows, roles and roadmap.
2. [ER diagram](ER-DIAGRAM.md) — proposed entity relationships.
3. [Decisions and open gaps](DECISIONS-AND-GAPS.md) — unresolved design choices and safety gates.
4. [Unifiedtransform comparison](UNIFIEDTRANSFORM-COMPARISON.md) — feature reference and licensing/architecture notes.

## Relationship to the public website

CoMS is a separate application from the public [AIOU Coaching Blogger site](https://aioucoaching.blogspot.com/). This documentation change does not alter Blogger pages/theme, the LMS, authentication, production data or deployment.

## Safe next steps

1. Compare the proposed model with the actual current CMS tables, policies, helpers and UI workflows.
2. Resolve differences before preparing any migration.
3. Test any approved schema change in an isolated test project first.
4. Add role-based tests and update the app only after the migration is reviewed.

**Status:** documentation only. No database migration was executed and no production service was changed.
