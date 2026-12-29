# Quality automation

This change adds three dependency-free Node.js checks and three GitHub Actions workflows. It is a maintenance safety net, not an approval, accuracy, privacy, accessibility or AdSense guarantee.

## Repository-aware paths

The repository stores Blogger Page fragments in root `p/`, Blogger Post fragments in root `post/`, standalone HTML tools in `tools/`, and the GitHub Pages portal in `site/portal/`. The checks use those actual paths; they do not assume a `blogger/p/` directory.

## 1. Weekly content audit

Workflow: `.github/workflows/weekly-content-audit.yml`  
Script: `automation/scripts/audit-content.js`

Runs every Monday at 06:00 UTC (11:00 Pakistan time) and can also be started manually.

Checks:
- Local `href` targets in root-level HTML, `tools/`, `site/portal/`, `p/` and `post/`.
- Presence of an AIOU-independence disclaimer in standalone full HTML pages. Blogger Page/Post fragments are excluded from this particular check because the Blogger theme can provide shared site-level disclosure.
- JSON syntax and the age of `data/*.json` files with `_meta.lastUpdated` (90-day review threshold).
- External scripts/stylesheets and inline event handlers are reported as review warnings, not automatic failures. An external resource is not automatically a tracker; inspect its provider, necessity and data flow.

Critical findings are written to `content-audit-report.md`, uploaded as a workflow artifact, added to the Actions summary, and used to open or update one GitHub issue. The script itself performs no network requests.

Run locally:

```bash
node automation/scripts/audit-content.js
```

## 2. Programme re-verification reminder

Workflow: `.github/workflows/reverify-programmes.yml`  
Script: `automation/scripts/check-staleness.js`

Runs on the first day of every third month at 06:00 UTC and can be started manually. It examines only entries whose `verification.status` is `verified`. An entry becomes due when `verification.lastVerified` is more than 90 days old, or when a verified entry has a missing/invalid date.

The workflow opens or updates a GitHub issue listing the affected programme and recorded official source. It never fetches or scrapes AIOU pages and never changes programme data. A human must re-open the official source and update the date/checker only after verifying the facts.

The current `data/programmes.json` is a draft skeleton whose entries are unverified placeholders. Therefore the reminder should currently report no verified entries due; it does not validate or certify those placeholders.

Run locally:

```bash
node automation/scripts/check-staleness.js
```

## 3. Pull-request public content guard

Workflow: `.github/workflows/public-content-check.yml`  
Script: `automation/scripts/check-public-content.js`

On a PR touching public HTML, it checks only the changed HTML files in `p/`, `post/`, `site/portal/`, `tools/` or the repository root. A manual workflow run scans all those public HTML locations.

Blocking checks:
- Unsupported claims such as guaranteed marks/admission/results or claims that AIOU endorses/approves the service.
- Missing independence disclaimer in standalone full HTML pages. Blogger Page/Post fragments are exempt from this file-level check.

External script references are warnings, not blockers. The check is regex-based and source-text based: it can miss paraphrases, claims in images/PDFs, unusual whitespace, or contextual false positives. A disclaimer string in source does not prove that it is visible or understandable to visitors. Human review remains required.

Run locally against all public HTML:

```bash
node automation/scripts/check-public-content.js --all
```

## Cost, privacy and academic-integrity boundaries

- No paid API, AI generation, scraping, external-link requests or new runtime dependency is added.
- Scripts read repository files only. GitHub Actions uses GitHub-hosted runners, checkout and the GitHub API to publish issue reports.
- No student records, assignments, uploads, credentials or production database are read or changed.
- No Blogger auto-publishing, Vercel/Firebase/Supabase deployment, DNS change or production configuration change occurs.
- These checks do not generate or complete assessed student work. Students remain responsible for their own authorship.
- GitHub Actions usage is subject to the repository/organization's included minutes and billing settings; this design adds scheduled workflow runs. Check available quota before enabling/using beyond included limits.

## Validation and review

The scripts are dependency-free and use Node.js built-ins. The PR's GitHub Actions checks should be reviewed before merge. No local test or workflow execution is claimed unless a run result is visible in the PR.

Suggested review:
1. Inspect the weekly audit report and decide which findings are real issues versus expected external resources.
2. Confirm the independence disclosure is visibly present on every public full page.
3. Confirm every programme marked verified has an exact official AIOU source, a human checker and a valid date.
4. Review workflow permissions and issue comments.
5. Keep this PR unmerged until the checks and report are reviewed.

## Rollback

Close the pull request or revert its commits. The workflows do not deploy or publish site content. Deleting the three workflows stops their scheduled runs; deleting the scripts/docs removes the checks.
