# Platform integration phase 1 — implementation record

## Scope and safety boundary

This phase is implemented on an isolated feature branch. It does not merge, deploy, apply Supabase migrations, alter provider settings, or write to production databases. Existing Blogger, CMS, LMS and student records remain in place.

## Verified repository configuration

- Firebase project reference in `.firebaserc`: `aioucoaching-5c106`.
- Firebase Hosting manifests define separate `cms` and `lms` targets, but the checked-in `.firebaserc` currently has empty Hosting target mappings. The actual Firebase Hosting site IDs must be read from the Firebase project before a mapping can be committed.
- The previous Firebase manual workflow used project ID `aioucoaching`, checked out a hard-coded unrelated feature branch, and did not deploy Storage rules. The workflow now uses the documented project ID, the selected workflow ref, validates both Hosting target mappings before deployment, and includes Storage rules in its explicitly manual deployment command. The unused config-generation step was removed: the Firebase SDK starter is under `firebase/`, but Firebase Hosting currently serves only `cms/` and `lms/`; the standalone Firebase UI is not currently wired into those two Hosting targets.
- Firebase Web SDK code is a separate non-LMS PWA starter. It is not proof that Firebase Auth, Firestore, Storage or FCM are enabled in the live project. Real web app settings and the FCM VAPID key are supplied through repository variables/configuration; no credentials are committed.
- CMS and LMS use separate browser-visible Supabase publishable keys and separate project URLs in their respective config files. No service-role or secret key is added to browser code. The CMS project `rumigitmputjpemgwpza` is currently `ACTIVE_HEALTHY`; the configured LMS project `tjfqkawhojobdartjoki` is currently `INACTIVE`. The LMS README also names a different project ref (`ktmeipbspavgvgecqzwg`), so the intended LMS database identity is unresolved and must not be changed until the owner verifies it.
- The current PR head is `fad92827092f4061db218a7b08cd89792a43dc26`. GitHub reports successful Vercel preview deployments for CMS and LMS, and successful Netlify deploy-preview checks for `aioucoaching` and `aioucoaching-lms`. These are provider build/deploy checks only; they do not prove application routes, Supabase connectivity, authentication, or GLM chatbot behavior. The connected Netlify account, production site settings, deploy context and environment variables have not been independently verified.
- Vercel project identities have changed across provider-generated comments: the preview comment identifies an LMS project named `aioucoaching-lms` with root `lms`, while earlier inventory identified `aiou-coaching`. Verify the canonical project mapping in the Vercel dashboard before changing settings or promoting. Do not alter domains.
- Cloudflare's automatic PR preview comments reported failed builds for workers `aioun-coaching` and `aioucoaching` on parent commit `f9bceb4eb5be54d851d15518496ccebbf191bea0`, with no deployment. The later PR head is a docs-only child commit; this does not establish a failure or success of the separate GLM Worker endpoint. Cloudflare build logs and runtime endpoint testing remain outstanding.

## Required provider-side verification before enabling live workflows

1. In Firebase Console, verify project ID `aioucoaching-5c106`, Firebase Authentication email/password provider, Firestore database, Storage bucket, Cloud Messaging Web Push certificate and the two existing Hosting site IDs.
2. Populate `.firebaserc` target mappings only with those exact, already-existing site IDs. Do not create, delete or rename Hosting sites as part of this code change.
3. Configure the matching Firebase repository Actions variables and the service-account secret in GitHub. The manual workflow fails closed if the project ID or Hosting target mappings do not match.
4. Resolve the LMS Supabase project identity conflict: `lms/supabase-config.js` points to `tjfqkawhojobdartjoki`, while `lms/README.md` names `ktmeipbspavgvgecqzwg`. The configured project is currently `INACTIVE`. Verify the intended project in the Supabase dashboard and confirm it is healthy before changing config or running live LMS tests. CMS project `rumigitmputjpemgwpza` is `ACTIVE_HEALTHY`. No migrations are applied here.
5. Verify Vercel project IDs, root directories, GitHub connection and environment variable names against live project settings. The team has separate `aioucoaching` (CMS) and `aiou-coaching` (LMS) projects; their latest deployment summaries are `READY`, but production target and root-directory settings still require verification. Never print or copy secret values into logs or browser files.
6. Wait for the Netlify deploy-preview check to finish, then verify the Netlify site ID, linked repository/branch, build command, publish directory, deploy contexts and required environment variable names from the connected Netlify account.

## End-to-end test plan (staging only)

- Register a dedicated test student; verify email/password sign-up, sign-in, sign-out and password reset.
- Verify a test user's own Firestore profile read/write boundary and that another user's profile is inaccessible.
- Upload and download an allowed test file; verify oversized/disallowed uploads and cross-user access are denied.
- Request a browser push token with consent, store it under the signed-in test user, and verify a trusted server-side notification send. Never use a real student's account or broadcast to production users.
- Verify CMS and LMS connect only to their designated Supabase projects; run read-only health/schema checks first and role/RLS tests using synthetic accounts.
- Verify Vercel and Netlify preview deployments and route smoke tests without promoting production. Provider status checks currently pass, but route/API runtime checks are not yet confirmed.
- Inspect Cloudflare build logs for the failed automatic PR worker previews and separately test the GLM Worker endpoint with an authorized test credential; never expose the token in logs or browser code.

## Explicitly not done

- No Firebase project settings or Hosting sites were changed. The standalone Firebase SDK page remains unconfigured and is not deployed by these CMS/LMS Hosting targets.
- No Firebase deployment or rules deployment was run.
- No Supabase migration, SQL write, data import, or production DB operation was run.
- No manual Vercel/Netlify deployment, environment-variable write, domain change or production promotion was initiated. Automatic Vercel and Netlify preview checks on the current PR head report success; these are not runtime tests. Cloudflare automatic worker preview builds failed on the parent commit and did not deploy.
- No existing PR was merged or modified.
