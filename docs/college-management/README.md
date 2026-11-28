# College Management System — planning docs

**Status: planning only. No code, no database, no deployment.**

This folder holds the owner-approved functional blueprint for a separate single-college management web application (attendance, manual fees, three-stage academic approval).

| File | Purpose |
| --- | --- |
| `BLUEPRINT.md` | Finalized blueprint as supplied by the owner |
| `ER-DIAGRAM.md` | Mermaid ER diagram derived from the blueprint, plus 10 open gaps to resolve before the schema spec |

## Boundary with the AIOU Coaching site

- The College Management System is a different product from the public AIOU Coaching Blogger site. It is documented here at the owner's request, in `docs/` only.
- Nothing in `p/`, `post/`, `tools/`, `theme/`, `lms/`, `js/`, workflows or Supabase configuration depends on these files.
- Per `AGENTS.md`, LMS/infrastructure work stays behind the Blogger/AdSense mission. Any implementation needs a separate explicit request, its own Supabase project (or schema) and its own review. Do not run migrations against the existing AIOU Coaching Supabase project.
