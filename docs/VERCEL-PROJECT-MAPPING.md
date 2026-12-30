# Vercel project mapping

Both Vercel projects use the GitHub repository `nationalistacademy/Aioucoaching`, but each project is configured with its own root directory.

| Vercel project | Root directory | Supabase project |
|---|---|---|
| `aiou-coaching` (LMS) | `lms` | AIOU Coaching LMS (`ktmeipbspavgvgecqzwg`) |
| `aioucoaching` (Coaching Management System) | `cms` | CMS (`rumigitmputjpemgwpza`) |

Only public Supabase publishable keys may be stored in browser configuration files. Secret and service-role keys must remain in trusted server-side environment variables. Do not use the CMS database for LMS records or vice versa unless an explicit sync contract is implemented.

The CMS initial interface is read-only and uses Supabase RLS. PDF import, profile autofill, academic sync and similarity checks are roadmap items, not live features.


Product-facing name: **AIOU Coaching Management System**. The Vercel project slug `aioucoaching` is intentionally retained to avoid breaking existing domains and deployment wiring. The current implementation branch is a Preview release; Production has not been changed.
