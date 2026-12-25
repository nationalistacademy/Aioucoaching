# Beast Mode — Study Design System and UX Specification

## Purpose
Create a calm, readable, responsive learning environment for Nationalist Academy – AIOU Coaching. The design system supports long study sessions and scales across the Learning Hub, course overview, lesson reader and practice quiz. The platform remains independent and is not affiliated with AIOU.

## User flow
1. Learner opens the Learning Hub and chooses a destination: courses, study planner, academic record or notices.
2. Learner opens a course overview and reviews the learning path and locally saved demo progress.
3. Learner enters the distraction-reduced lesson reader, reads the unit and marks it complete.
4. Learner opens the practice quiz, answers questions, submits and reviews explanations.
5. Learner can switch Light/Dark mode at any time. The preference persists in the same browser/device and does not require an account.
6. Learner returns to the course overview or dashboard using persistent, clearly labelled navigation.

## Wireframe structure
### Learning Hub
- Header: brand breadcrumb, appearance toggle, main-site and sign-in links.
- Hero: one clear value statement, short bilingual-friendly explanation and primary dashboard CTA.
- Body: four quick destinations; learning journey; portal transparency notices.
- Footer: independent-platform disclaimer.

### Course overview
- Header: brand, appearance toggle and dashboard return link.
- Hero: course title, course context, demo-content disclosure and Start learning CTA.
- Body: lesson sequence; progress summary; course details; practice quiz link.
- Footer: independence disclaimer.

### Lesson reader
- Header: brand, appearance toggle and course return link.
- Hero: lesson title and estimated reading context.
- Body: lesson sequence navigation; readable lesson content; completion action.
- Footer: local-demo progress disclosure and Learning Hub link.

### Practice quiz
- Header: brand, appearance toggle and course return link.
- Hero: quiz purpose and number of questions.
- Body: labelled question groups; submit/retry actions; explanation feedback; clear note that the score is not an official grade.
- Footer: independence disclaimer.

## Design tokens
| Token | Value | Use |
|---|---|---|
| Brand | #F67938 | Primary actions and active states |
| Brand hover | #E96525 | Hover/pressed primary action |
| Brand ink | #8E390D | Orange text on light surfaces |
| Ink | #171717 | Primary light-mode text |
| Muted | #626262 | Secondary light-mode text |
| Canvas | #F7F6F4 | Light page background |
| Surface | #FFFFFF | Cards and panels |
| Soft surface | #FFF4EC | Subtle emphasis |
| Success | #176B43 | Positive feedback |
| Danger | #A32620 | Error messaging |
| Dark canvas | #171615 | Dark-mode page background |
| Dark surface | #22201E | Dark-mode cards |
| Dark text | #F4F1EE | Dark-mode primary text |

Typography: system-first Inter/DM Sans stack. Hero 29–48px responsive; page title 26–42px; section title 19–22px; body 14–16px with 1.65–1.85 line height; metadata 11–13px.

Spacing: 8pt rhythm (4, 8, 12, 16, 24, 32, 48px). Radius: 10px small controls, 16px cards, 22px hero surfaces. Touch targets: minimum 44px. Focus: visible orange outline with offset and soft ring. Motion: short hover transitions; honor prefers-reduced-motion.

## Micro-interactions and UX copy
- Theme toggle: “Dark mode” / “Light mode”; accessible name updates to “Switch to … mode”.
- Lesson completion: “Lesson completed” and disabled state after completion.
- Quiz: “Submit answers”, “Try again”, and concise answer explanations.
- Empty course list: “Filhal koi published course available nahi.”
- Empty planner: “Aapka study planner abhi khaali hai.”
- Network/load issue: retain visible content and show a recoverable refresh/retry message rather than a blank screen.
- Avoid streaks, points or badges until real activity events exist; do not manufacture motivation metrics.

## Edge cases
- Offline: previously loaded static pages and locally saved theme preference remain available; server-backed dashboard data may not refresh and should explain that limitation.
- Zero data: show a helpful empty state and next action; never display fabricated enrolments, marks or notices.
- Storage unavailable: theme still changes for the current page session; persistence is best-effort.
- Reduced motion: remove non-essential transitions and animations.
- Keyboard/screen reader: semantic buttons and links, visible focus, accessible toggle label and aria-pressed state.
- Small screens: fluid layout, safe-area padding, no horizontal overflow, and 44px minimum touch targets.

## Implementation boundary
The theme preference is stored locally under `aio-coaching-study-theme`. This change does not read or write Supabase, alter authentication, create real progress records, or claim official AIOU content. The lesson and quiz remain clearly labelled sample/demo content.
