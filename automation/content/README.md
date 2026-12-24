# SEO content automation

This folder creates and publishes search-focused study guides for AIOU Coaching without paid APIs.

## How it works

1. **Brief** — add or edit an item in [`queue.json`](queue.json). It contains the title, meta description, primary keyword, quick answer, sections, FAQs, internal links and sources.
2. **Validate** — `npm run content:check` checks SEO rules: title and description length, keyword placement, section structure, FAQ count, internal links, HTTPS sources, minimum length and banned guarantee claims.
3. **Approve** — a human reviews every fact, date and link and sets `"approved": true`. Unapproved items never publish.
4. **Schedule** — set `"status": "scheduled"` and `"scheduled_for": "YYYY-MM-DD"` (Pakistan time). The daily workflow runs `npm run content:publish`, which marks due items as published.
5. **Publish** — the pipeline writes:
   - `post/<slug>/post.html` — Blogger body fragment (manual paste into Blogger; repository commits do not publish to Blogger)
   - `site/blog/<slug>.html` — standalone article page with canonical, meta description, Article and FAQPage JSON-LD
   - `site/blog/index.html` — list of published guides
   - `automation/content/drafts/<slug>.html` — preview for approved items that are not due yet
   - `automation/content/catalog.json` and `cms/content-schedule.json` — schedule snapshot shown in the CMS **Content Schedule** panel

## Commands

```bash
npm run content:check
npm run content:generate
npm run content:publish
node automation/content/pipeline.js publish --today=2026-12-25
```

## Workflow

[`.github/workflows/seo-content.yml`](../../.github/workflows/seo-content.yml) runs a check and publish every day at 03:00 UTC (08:00 Pakistan time). It can also be started manually. It never pushes to `main`: it pushes generated content files to the `automation/seo-content-publish` branch and opens (or updates) a pull request for human review. No secret or API key is needed.

## Editorial rules

- Write original, accurate, useful content for AIOU learners. No thin or mass-generated pages.
- Never invent AIOU dates, fees, course codes, marks, results or policies. Link to official sources for facts that can change.
- Never promise rankings, marks, admission or approval. The validator rejects common guarantee claims.
- Students keep authorship of assessed work. Tools support learning, not cheating.
- Keep internal links to verified live pages (`https://aioucoaching.blogspot.com/...`).
- One search intent per article. Update existing briefs instead of publishing duplicates.
- WordPress/Blogger live publishing stays manual until the owner explicitly approves a live publish step.
