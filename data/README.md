# `data/` — single source of truth

Yeh folder portal, catalogue aur tools directory ka canonical data source hai. Koi page programme ya tool ko manually hardcode na kare; generated/runtime consumers isi data contract ko follow karein.

## Gate rules

1. Har programme ki `verification.status` in mein se ek hogi: `unverified`, `in-review`, `verified`.
2. `verified` entry ke liye valid `lastVerified` (YYYY-MM-DD), exact HTTPS `officialUrl`, aur `checkedBy` lazmi hain.
3. `publication: "published"` sirf verified programme par allowed hai.
4. Tools ka `status: "live"` sirf tab allowed hai jab `path` repository mein mojood file ko point kare.
5. IDs unique kebab-case hon.
6. `sendsDataOffDevice` aur privacy fields ko tool ke actual code/config se audit kiye baghair verified na samjhein.

## Verification checklist

- AIOU official website `https://aiou.edu.pk/` se shuru karein.
- Duration, eligibility, mode, fields ya fees sirf source mein explicitly stated hon to add karein.
- `officialUrl` mein exact source page daalein.
- `verification.checkedBy` aur `lastVerified` fill karein, phir status `verified` karein.
- Current admission/session-specific facts ko dated notice/prospectus se link karein.

## Validate

```bash
node automation/scripts/validate-data.js
```

Exit code `1` ka matlab validation errors hain; CI isi par fail hota hai.

## Scope exclusions

- Blogger post/page content aur theme code
- Student records, credentials, tokens, private inbox content
- Live hosting, Firebase, Supabase, Blogger ya Vercel configuration
