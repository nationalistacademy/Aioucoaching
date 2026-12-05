# AIOU Coaching — Blogger Editorial Design System

**Status:** Implementation specification for feat/blogger-editorial-ux-refresh  
**Reference:** UI UX Pro Max skill (MIT), consulted product, style, color, typography, landing-pattern, UX and HTML-stack catalogues.

## Product match and direction

- Primary match: Magazine / Blog (#67), because the public Blogger experience is content-led and article-heavy.
- Secondary match: Online Course / E-learning (#43), because readers are AIOU learners who need clear steps, course information and practical tools.
- Style: Swiss Modernism / Minimalism — strong hierarchy, restrained surfaces, clear spacing, content before decoration.
- Pattern: Content-first editorial pages with a clear next action; article pages prioritize title, short answer, readable body, tables, FAQs and related resources.
- Typography: Humanist system sans stack for body copy and existing Bricolage Grotesque headings where already loaded. This follows the News Editorial / readable-content direction without adding another blocking font request.
- Motion: Low intensity. Short state transitions only; no continuous animation, parallax or card scaling.

## Design tokens

| Token | Value | Purpose |
|---|---|---|
| Canvas | #F6F7F9 | Calm page background |
| Surface | #FFFFFF | Article, card and widget surfaces |
| Ink | #202938 | Main text |
| Muted | #596579 | Supporting text |
| Border | #E4E8EE | Dividers and component boundaries |
| Brand orange | #F67938 | Decorative brand accent |
| Primary action | #B84B16 | White-text button background (5.18:1) |
| Link text | #92390F | Accessible text link (7.46:1 on white) |
| Navy | #17243A | Header/footer and strong structure |
| Learning teal | #0D9488 | Secondary learning/success state |
| Radius | 14px | Shared card radius |
| Shadow | 0 2px 12px rgba(23,36,58,.045) | Low elevation |

Dark mode maps the same semantic tokens to deep navy surfaces, light text and a lighter orange accent. Components must never rely on color alone to communicate state.

## Layout and content rules

- Main article measure: approximately 70–78 characters per line on desktop.
- Body copy: 16px minimum on mobile, 17px on desktop, line-height 1.72–1.78.
- Use the Blogger-rendered title as the page's main heading; body sections start at h2.
- Use short paragraphs, descriptive section headings, ordered steps and responsive tables.
- Article images retain intrinsic aspect ratio, descriptive alt text and reserved dimensions where known.
- Related links appear after the useful answer, not as competing hero actions.
- Search, labels and navigation remain discoverable on touch and keyboard.
- Urdu content uses local dir=rtl blocks and CSS logical properties; document direction remains controlled by Blogger.

## Components

- Header/navigation: solid surface, clear active state, 44px control height, compact dropdowns.
- Archive cards: semantic surfaces, consistent borders, restrained hover feedback, no glass blur or scale.
- Article surface: readable max-width, visible heading hierarchy, comfortable paragraphs and lists.
- Tables: semantic headers, horizontal overflow within their own region, no page-level horizontal scroll.
- FAQ: native details/summary, visible focus and comfortable hit area.
- Forms: visible labels, 44px controls, explicit focus and submission/error feedback.
- Quick answer: concise, high-contrast callout with a brand border.
- Footer: solid navy with readable links and no decorative blur.

## UX / accessibility acceptance checks

- Normal text contrast target at least 4.5:1 in light and dark modes.
- Keyboard order follows visual order; visible focus on links, buttons, inputs and summaries.
- Touch controls are at least 44px high where practical, with 8px spacing.
- No hover-only interactions; reduced-motion preference removes non-essential transitions.
- Images have meaningful alt text; decorative images use empty alt.
- No mobile horizontal overflow at 320px, 375px, 768px, 1024px and 1440px.
- Long headings, badges, URLs and Urdu/English mixed strings wrap without clipping.
- Keep browser zoom enabled and preserve semantic table/list markup.

## Anti-patterns deliberately avoided

- Generic AI gradients, neon accents, glassmorphism everywhere, excessive pill buttons and oversized floating cards.
- Emoji used as structural icons; use the theme's existing SVG icon system.
- New CDN dependencies, analytics, tracking or paid services.
- Fake testimonials, fabricated numbers, placeholder ad slots, unverified pricing or claims of AIOU affiliation.
- Replacing the JetTheme XML shell, widgets, Blogger includes or Supabase integration.

## Scope

Theme-level changes apply to all Blogger archive and post views using this theme, including posts whose body HTML is not mirrored in this repository. Repository page-body sources receive scoped chrome rules and shared token alignment. The canonical post starter is updated. No live Blogger content or theme is published automatically by a Git commit.
