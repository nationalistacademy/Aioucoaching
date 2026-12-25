# AIOU Coaching React frontend foundation

This is an isolated React + Vite migration preview. It is not a replacement for the live Blogger site, LMS, CMS or study tools.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build

```bash
npm run build
npm run preview
```

## Current routes

- `/` — migration overview
- `/public` — public website migration placeholder
- `/student` — student LMS migration placeholder
- `/tutor` — tutor workspace migration placeholder
- `/admin` — admin workspace migration placeholder
- `/cms` — CMS migration placeholder
- `/tools` — tools/library migration placeholder

The placeholders deliberately do not authenticate users, query Supabase, or perform writes. Do not connect this app to production until the corresponding phase's data contract, RLS tests and release gate are approved.
