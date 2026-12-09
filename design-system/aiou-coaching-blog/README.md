# AIOU Coaching — Design System (Blogger Editorial)

**Status:** Implementation spec for the Blogger editorial UX refresh.
**Source of truth:** `MASTER.md` (product match, direction, tokens, components, UX checks).

## What this folder contains

| File | Purpose |
|---|---|
| `MASTER.md` | Product match, direction, design tokens, layout/content rules, components, UX/a11y acceptance checks, anti-patterns. |
| `tokens.css` | CSS custom properties: colors (light + dark), typography, spacing, radius, shadows, layout, motion, z-index. |
| `components.css` | Reusable UI components built on the tokens: header/nav, buttons, cards, forms, footer, callout, article, FAQ, grid, utilities. |

## How to use

1. Load `tokens.css` first, then `components.css`.
2. Wrap page content in an element with class `ac` so scoped resets/typography apply.
3. Use `ac-*` classes for components. All colors come from `--color-*` tokens — never hardcode hex values in component CSS.
4. Dark mode: set `data-theme="dark"` (or `"light"`) on `<html>` or a container; otherwise it follows `prefers-color-scheme`.
5. Urdu content: add `lang="ur"` or class `urdu`/`rtl` to enable Nastaliq font + RTL.

## Brand identity

- Public brand: **AIOU Coaching** (independent; not affiliated with Allama Iqbal Open University).
- Accent: brand orange `#F67938` (decorative), `#B84B16` (primary action, 5.18:1 on white), `#92390F` (text link, 7.46:1 on white).
- Structure: navy `#17243A`.
- Canvas: `#F6F7F9`, surface `#FFFFFF`, ink `#202938`.

## Conventions

- Mobile-first. Breakpoints: 640, 768, 1024, 1280, 1440.
- Minimum touch target 44px. Visible focus on every interactive element.
- `prefers-reduced-motion: reduce` disables transitions/animations.
- No hover-only interactions. No glassmorphism-everywhere. No new CDN deps without approval.
- Urdu + English mixed text must be validated for RTL/LTR and wrapping.

## Blogger / fragment rules

- These files are for the static site and theme development. Blogger body fragments (`p/`, `post/`) must use absolute links (`https://aioucoaching.pk/...`) and never repo-relative paths.
- Theme XML (`theme/Blogger XML/aioucoaching.xml`) is uploaded manually; repository commits do not publish Blogger content.
- AIOU disclaimer must appear in the footer of every page.

## Accessibility acceptance (from MASTER.md)

- Normal text contrast ≥ 4.5:1 in light and dark modes.
- Keyboard order follows visual order; visible focus on links, buttons, inputs, summaries.
- Touch controls ≥ 44px high, 8px spacing.
- No mobile horizontal overflow at 320/375/768/1024/1440.
- Long headings, badges, URLs and Urdu/English mixed strings wrap without clipping.
- Images have meaningful alt text; decorative images use empty alt.

## Anti-patterns (do not do)

- Generic AI gradients, neon accents, glassmorphism everywhere, excessive pill buttons, oversized floating cards.
- Emoji as structural icons (use SVG icon system).
- New CDN dependencies, analytics, tracking, or paid services without approval.
- Fake testimonials, fabricated numbers, placeholder ad slots, unverified pricing, or claims of AIOU affiliation.

## Change log

- 2026-12-08: Initial tokens.css + components.css created (Task 1 of Blogger full-stack master prompt).
