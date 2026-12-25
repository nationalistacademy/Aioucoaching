# Phase 5 — Focused Study Workspace

## Goal
Provide a practical study surface that helps learners concentrate and revise without changing authentication, student records or backend architecture.

## User flow
1. Learner opens Learning Hub and selects Study Workspace.
2. Learner selects a focus or break interval and starts, pauses or resets the timer.
3. Learner writes private notes; changes save locally in the current browser.
4. Learner reviews a flashcard question, reveals the answer and navigates the deck.
5. Learner returns to Learning Hub or the course overview.

## Wireframe
- Header: brand, theme toggle, Learning Hub return link.
- Intro: clear purpose and local-storage disclosure.
- Focus card: timer presets, countdown, start/pause/reset and session count.
- Notes card: labelled textarea, character count, save status and clear action.
- Flashcards: question/answer card, reveal action, previous/next controls and review count.
- Footer: independent-platform disclaimer and course return link.

## Design tokens
Uses the shared study design system: orange #F67938, dark canvas #171615, light canvas #F7F6F4, system Inter/DM Sans stack, 8pt spacing rhythm, 10/16/22px radii, visible focus rings and minimum 44px controls.

## Microcopy
- Timer: “One task. One session. Start when ready.”
- Pause: “Resume whenever you are ready.”
- Notes placeholder: “Write a key idea, question or summary…”
- Flashcards: “Try to recall the answer before revealing it.”
- Storage warning: “Storage unavailable · copy notes before leaving”.

## Edge cases and boundaries
- Zero notes: empty textarea with a clear prompt; no fabricated notes.
- Storage blocked/full: notes remain editable for the current session and show a warning; persistence is best-effort.
- Offline: timer, notes and flashcards are browser-local and do not need a network request once the page has loaded.
- Background tabs: timer uses a wall-clock deadline to account for throttled intervals.
- Timer completion: stops cleanly and updates the completed-focus counter only for the 25-minute focus preset.
- Accessibility: labelled textarea, semantic buttons, live status for timer and notes, pressed state for flashcard and theme toggle, visible focus, reduced-motion support.
- Privacy: no note sync, no server writes, no credentials or sensitive data requested. Flashcards are sample study prompts, not official AIOU content.
