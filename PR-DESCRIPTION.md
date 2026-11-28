# PR: Blogger home page, student-portal polish, College Management planning docs

## 1. User goal and scope
Owner asked to combine (a) the AIOU Coaching Blogger work (complete home page with LMS/student-portal section, SVG icons instead of emoji, motion) and (b) the College Management System planning docs into this repository, on a branch.

## 2. Files changed and why
| File | Change |
| --- | --- |
| `p/home.html` | NEW. Blogger Page body fragment for `/p/home.html`: hero, quick access (links from the theme XML), student-portal section, programmes, tools, process, why-us, FAQ, CTA, disclaimer. Uses JetTheme tokens (`--jt-*`, `--glass-*`, `.dark-mode`). |
| `p/student-login.html` | MODIFIED (UI only). Emoji -> inline SVG icons, restrained motion, skeleton loading, focus-visible, Esc closes drawer, light-mode contrast fix (fixed dark chrome), drawer hidden when closed, ghost buttons restored, Supabase script pinned to `@2.45.4`. **Review the diff against the current repo file before merging.** |
| `docs/college-management/BLUEPRINT.md` | NEW. Owner blueprint, unchanged in substance. |
| `docs/college-management/ER-DIAGRAM.md` | NEW. Mermaid ER diagram + 10 open gaps. |
| `docs/college-management/README.md` | NEW. Scope boundary and status. |

## 3. Behavioural changes and non-goals
- `student-login.html`: no change to login flow, Supabase queries, `admin_update_student_details`, or `private.admin_set_student_card_fields`. The only non-visual change is pinning the Supabase CDN script version.
- Non-goals: no theme XML change, no Blogger publish, no Cloudflare/Firebase/Supabase configuration, no schema/migration, no College Management code.
- `p/home.html` hides the theme sidebar/comments/title on that page only via `body:has(#hm)`; it relies on the theme's own back-to-top, cookie bar and dark mode.

## 4. Security, privacy, legal, academic-integrity
- No secrets added. `student-login.html` still contains the existing Supabase URL and **publishable** key only.
- Home page keeps the "independent, not affiliated with AIOU" notice and links Disclaimer/Privacy/Terms; no guaranteed marks/admission/AdSense claims; FAQ states that assignments are not written for students.
- **Owner must verify these carried-over claims before publishing:** "From PKR 999", "Study plan within 24 hours", "WhatsApp + Video Call", "Online (All Pakistan)".
- Unverified marketing stats from the standalone hub (50,000+ students, 500+ assignments, 4.9 rating) and the "Worker Setup" commands section were intentionally NOT carried over.
- Student-portal link is assumed to be `/p/student-login.html` (confirm).
- College docs: planning only. Biometric (camera) data needs a consent + retention design before any build (see ER-DIAGRAM gap 10).

## 5. Tests run and results
| Check | Result |
| --- | --- |
| `node --check` on the inline scripts of `home.html` and `student-login.html` | Passed |
| JSON-LD in `home.html` parsed as valid JSON | Passed |
| Every `<use href>` icon in `home.html` has a matching `<symbol>` | Passed |
| Every internal `/p/...` link in `home.html` exists in the theme XML menu/footer or is the student-login page | Passed |
| No emoji characters left in either HTML file | Passed |
| Rendering in a real browser / Blogger preview (light + dark, mobile + desktop) | **Not run** |
| Mermaid diagram rendering on GitHub | **Not run** |
| Login / Supabase / admin RPC behaviour | **Not run** (needs live test page and test account) |
| Repo lint/build/test suite | **Not run** |

## 6. Manual QA and rollback
QA: paste each `p/*.html` into a temporary Blogger Page (HTML view); check light/dark, 360px and desktop widths, keyboard focus, reduced-motion (OS setting), drawer open/close, and login with a test account.
Rollback: revert this PR. Repository commits do not publish Blogger content, so nothing live changes until a page is pasted manually.

## 7. Deployed?
No.
