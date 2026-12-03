# Programme verification guide

**Audience:** repository owner. This is an internal workflow, not public marketing copy.

## Verification standard

A programme may be marked `verified` only when the owner has checked its current details against an exact official AIOU source.

1. Start at https://aiou.edu.pk/ and navigate to the current official programme page or prospectus.
2. Confirm the exact programme name and every detail being published: level, mode, duration, eligibility and fields.
3. Put the exact official page URL in `verification.officialUrl`.
4. Set `verification.lastVerified` to the date checked in `YYYY-MM-DD` format.
5. Set `verification.checkedBy` to the owner's name or initials.
6. Only enter details explicitly stated by that source. Leave unavailable facts null or empty; do not infer them.
7. Run the data validator and rebuild the generated page before opening a PR.

The generator enforces the publication gate in code: draft entries never reach the public page, even if another field is accidentally marked verified. For published entries it enforces HTTPS and requires verified programme source URLs to use `aiou.edu.pk` or an official subdomain. It also requires a valid verification date and checker. The existing data validator remains the authoritative project-wide schema gate.

## Safe workflow

1. Edit one entry in `data/programmes.json`.
2. Keep it `unverified` or `in-review` until every required source check is complete.
3. For a verified entry, fill the source URL, date and checker, then set `verification.status` to `verified`.
4. Run:

```bash
node automation/scripts/validate-data.js
node automation/scripts/build-portal-programmes.js
node automation/scripts/build-portal-programmes.js --check
```

5. Review the generated HTML and open a PR. Never hand-edit `site/portal/programmes.html`.

## Public rendering gate

- `publication: "draft"`: the entry is excluded entirely from the public page, regardless of its verification status.
- `publication: "published"` and `verification.status: "verified"`: full detail is shown with a last-verified date and official source link.
- `publication: "published"` and `verification.status: "unverified"` / `"in-review"`: only the programme name and “Still being verified” status are shown. Level, mode, duration, eligibility, fields and fees are not rendered.
- If no entries are published, the public page shows an empty state and a count of draft entries in review; it does not expose their names or details.
- AIOU Coaching is independent; official admission decisions and current requirements must be confirmed with AIOU.

## Corrections and review

If a source cannot be re-confirmed, downgrade the entry to `unverified` and rebuild the page. Re-check details after relevant admission-cycle updates and whenever AIOU changes its official prospectus or programme pages. Do not claim an automatic weekly link checker unless a configured workflow actually performs that check.
