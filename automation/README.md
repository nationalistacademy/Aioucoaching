# Automation

All repository automation lives in this folder. Nothing here publishes to Blogger, Supabase, Vercel or any other live service.

## Layout

| Path | Purpose |
|---|---|
| `automation/scripts/` | Dependency-free build and validation scripts: portal generators, data validation, inline-script check, link check, vendor copy and site directory. |
| `automation/content/` | SEO content pipeline: reviewed article briefs (`queue.json`), renderer/publisher (`pipeline.js`), generated drafts and the schedule snapshot used by the CMS panel. |

## Commands

```bash
# Build / validation
npm run check:inline-scripts
node automation/scripts/validate-data.js
node automation/scripts/build-portal.js --check
node automation/scripts/build-portal-landing.js --check
node automation/scripts/build-portal-programmes.js --check
npm run build:site-directory
npm run build:vendor

# SEO content
npm run content:check       # validate briefs and verify generated files are in sync
npm run content:generate    # render drafts and Blogger fragments
npm run content:publish     # publish approved items whose schedule date has arrived
```

See [`content/README.md`](content/README.md) for the content workflow and editorial rules.
