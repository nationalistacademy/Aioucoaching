# Portal deployment and workflow setup

This document describes the repository workflows added for the independent AIOU Coaching portal. It does not mean that a deployment has been run.

## Before enabling production deployment

1. Confirm the Vercel project is configured with its project root set to `site/portal`.
2. Add these GitHub Actions secrets in repository settings:
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`
3. Confirm the Vercel project is the intended AIOU Coaching portal project.
4. Run the local build and checks below, review the generated files, and commit them.
5. Only then merge an approved change to `main`. The deployment workflow is restricted to `main`; a manual dispatch from a feature branch is skipped.

## Local build and preflight

Run from the repository root:

```bash
node automation/scripts/validate-data.js
node automation/scripts/build-portal.js
node automation/scripts/build-portal-landing.js
node automation/scripts/build-portal-programmes.js
node automation/scripts/build-portal-tools.js

node automation/scripts/build-portal.js --check
node automation/scripts/build-portal-landing.js --check
node automation/scripts/build-portal-programmes.js --check
node automation/scripts/build-portal-tools.js --check
```

Commit the generated outputs, including `site/portal/tools/`. The tools builder copies only entries marked `status: "live"` in `data/tools.json` from repository-root `tools/` into the Vercel root at `site/portal/tools/`. It records its generated files in `automation/.generated-tools-manifest.json (kept outside the public deploy root)` and removes only previously generated files when they are no longer live.

The generated-pages CI workflow checks that the committed copies are current. The deploy workflow checks the same files before building.

## Production deploy workflow

`.github/workflows/deploy-portal.yml` supports:
- Pushes to `main` affecting portal source, data, generators, or generated output.
- Manual dispatch only when the selected ref is `main`.

The workflow validates data and generated pages before invoking Vercel. It builds and deploys from `site/portal` using the Vercel project secrets above. Do not manually dispatch it until the local preflight has passed and the change has been reviewed and merged.

## Blogger draft workflow

`.github/workflows/blogger-draft.yml` is manual-only and restricted to `main`. It accepts only source files under `p/` or `post/`, validates the resolved path against workspace traversal and symlink escape, and creates a Blogger draft with `isDraft=true`. It does not publish a post.

Required GitHub Actions secrets:
- `BLOGGER_BLOG_ID` (numeric Blogger blog ID)
- `BLOGGER_CLIENT_ID`
- `BLOGGER_CLIENT_SECRET`
- `BLOGGER_REFRESH_TOKEN`

Review and publish drafts manually inside Blogger. Repository commits do not publish Blogger content.

## Rollback and status

- No production deployment is performed by creating this branch or opening its PR.
- To undo these workflow changes, revert the P0 PR.
- If a production deployment has already happened after a future merge, use the Vercel dashboard to promote the previous known-good deployment, then revert the triggering commit.
- Blogger drafts can be deleted or left unpublished from the Blogger dashboard; this workflow does not publish them.
