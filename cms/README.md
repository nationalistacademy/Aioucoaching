# AIOU Coaching CMS

This is the separate College Management System application, deployed from the `cms/` directory.

## Supabase connection

- Project: CMS
- Project ref: `rumigitmputjpemgwpza`
- Browser config: `supabase-config.js` (publishable key only)
- The app uses Supabase Auth and relies on database RLS for all data authorization.

## Current scope

- Staff sign-in (no public self-registration)
- Read-only overview counts and recent people directory
- Academic, attendance and finance record summaries
- Import/sync roadmap UI for planned modules

## Not yet enabled

PDF ingestion, automatic profile updates, academic record sync and assignment similarity checks are not active. They require a private storage bucket, trusted server-side processing, validation/review workflow, audit logging and explicit RLS policies. Do not expose service-role or secret keys in browser code.

## Local preview

Open `index.html` through a local static web server. Staff users must already exist in the CMS Supabase Auth project and have the correct database permissions. An authenticated session alone does not grant admin privileges.
