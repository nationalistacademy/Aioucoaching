# AIOU Coaching: Handoff Brief

Repo: https://github.com/nationalistacademy/Aioucoaching
Status date: 28 December 2026

## 1. Goal
- Blogger stays Blogger (HTML/XML).
- Everything else moves to PHP 8 + HTML5 + CSS3, with React only where interaction needs it.
- One design across all pages, mobile first, with a user-selectable colour theme.
- A GLM chatbot through a Cloudflare Worker.

## 2. Rules (always follow)
- Read `AGENTS.md` first.
- Independent service: never claim to be AIOU or affiliated with it.
- Never copy or upload AIOU books/PDFs. Link to the official source.
- Never invent course codes, fees, dates or eligibility. Every fact needs an official source URL and a "checked on" date.
- Guidance only: do not sell or generate assignments for students to submit.
- No secrets, tokens or `.env` in Git or in browser code.
- Work on a new branch. Do not push to `main` or delete old files without my approval.
- Show me screenshots (mobile and desktop) before moving to the next phase.

## 3. Current state
Nothing from these files has been pushed to GitHub.

| File | What it is | Based on |
|---|---|---|
| `php-site.zip` | `php-app/`: Home, Programmes (225), Contact, theme, chatbot widget | `feat/php-local-foundation` |
| `theme-and-chatbot.patch` | Theme switcher + chatbot for static HTML, `worker-chat/` | `main` (cb2da1d) |
| `blogger-theme-switcher.xml` | Blogger theme snippet | |
| `blogger-chatbot.xml` | Blogger chat snippet (needs worker URL) | |
| `premium-home.patch` | Optional restyle of the Blogger home page | `app-update` |

Known limits:
- React programme search and the chat button were not tested in a real browser with a live worker.
- The GLM worker is not deployed. It was tested only with a fake AI response.
- Theme switcher was tested on one static page. Hard-coded colours do not change.
- `programs.html` has an older `_aiouPagination` JavaScript error.

## 4. Tasks, in order

### Phase 1: PHP foundation
1. Create branch `php-site` from `feat/php-local-foundation`.
2. Unzip `php-site.zip` over it so that `php-app/` is updated.
3. Run: `php -S localhost:8000 -t php-app/public php-app/public/index.php`
4. Check `/`, `/programmes`, `/contact`, a 404, and `/health` (needs the database).
5. Host React files locally or confirm the CDN loads. Test programme search.

### Phase 2: Chatbot
1. Apply `theme-and-chatbot.patch` on a branch from `main`, then copy `worker-chat/` to the PHP branch.
2. `cd worker-chat && npx wrangler deploy` (model `@cf/zai-org/glm-4.7-flash`).
3. Add my website and Blogger origins to `ALLOWED_ORIGINS`.
4. Set the worker URL in `php-app/public/assets/chatbot.js`.
5. Add a proper rate limit (the current one is per isolate only).

### Phase 3: Programme detail pages
- Data: `php-app/src/programmes.json`.
- Source: https://aiou.edu.pk/sites/default/files/2026-07/Eligibility%20&%20Fee%20Autumn%202026.pdf
- Add route `/programmes/{level}/{code}` from one template. Some codes repeat (0105), so add a unique slug.
- Show name, code, mode, eligibility and official links.

Codes not found by number search in `academic-library/` or `data/`:
0220, 0333, 5577, 5579, 5580, 5581, 5582, 5583, 5584, 5585, 5587, 5588, 5589, 5590, 9031.

### Phase 4: Courses and books
- One level at a time: Matric, Intermediate, Associate Degree, BS, B.Ed, then postgraduate.
- Take course codes from each official prospectus. Reuse existing repo data only after checking it.
- Store as `course_code, title, programme_code, semester, source_url, checked_on`.
- Books: official soft-book links only.
- Leave unknown fields empty and list them for me.

### Phase 5: Move the rest
- Order: academic library, tools, student portal, LMS/login.
- First make an inventory: old URL, new URL, status.
- Add 301 redirects. Keep old pages until the new ones are verified.
- Do not rewrite login/database code without a written plan (repo uses Firebase and Supabase).

### Phase 6: Launch
- PHP hosting, document root `php-app/public`, HTTPS.
- Titles, descriptions, sitemap, robots.txt, privacy policy, terms, disclaimer, contact.
- Check keyboard use, contrast, and mobile speed.

## 5. Ask me before starting
1. Which PHP hosting and domain?
2. What is the Blogger address?
3. MySQL, or keep Firebase/Supabase?

## 6. Done means
- `php -l` passes on every PHP file.
- No console errors and no broken links on changed pages.
- You tell me what you tested and what you did not.

## 7. First prompt to paste
> Read handoff/FREEBUFF-HANDOFF.md and AGENTS.md. Do Phase 1 only. First tell me your plan and ask the questions in section 5. Do not push to main and do not delete anything.
