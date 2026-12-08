# Brand Positioning — AIOU = All-in-One University

**Status:** canonical. If any file contradicts this document, this document wins.
**Last updated:** 2026-12-07

---

## 1. What the name means

**AIOU = All-in-One University (Coaching).**

One platform that coaches students through *any* university's coursework — local or
global — wherever the student uploads assignments, research work or projects to an
LMS. Not one university. Every university.

| Element | Meaning |
|---|---|
| **All** | Every university, every programme, every semester, every LMS |
| **in One** | One account, one study plan, one assistant across all of them |
| **University** | Degree-level study (Matric → PhD), not school tuition |
| **Coaching** | Guided learning, feedback and structure — not ghostwriting |

**One-line positioning:** *All-in-One University Coaching — for every student, at every
university, on every LMS.*

**Urdu:** *AIOU (All-in-One University) — har university ke student ke liye, ek hi
coaching platform.*

---

## 2. Who we serve

Students enrolled at any local or global university who must submit assessed work
through an LMS:

- **Assignments** — essays, problem sets, lab reports, case studies
- **Research** — literature reviews, proposals, methodology, citations, theses
- **Projects** — capstones, final-year projects, group projects, presentations
- **Exams/quizzes** — LMS-hosted quizzes, midterms, practice papers

Typical LMS platforms: Moodle, Canvas, Blackboard, Google Classroom, Sakai,
D2L Brightspace, TalentLMS, and in-house portals (e.g. a university's own
assignment-upload system).

Typical institutions: open/distance universities, public universities, private
universities, and international online universities — see
`docs/UNIVERSITY-TARGETS.md` for the target list.

---

## 3. What we are not

- **Not affiliated with any university.** No endorsement, no partnership implied, no
  use of a university's name in the brand or domain.
- **Not a ghostwriting service.** Assignment help = outlines, structure, references,
  feedback. The student writes and submits their own work.
- **Not a degree mill**, not an admissions agent, not an exam proxy.

The old disclaimers that name Allama Iqbal Open University exist because "AIOU" used to
be read as that institution. Under this positioning, replace them with the
any-university disclaimer below.

### Canonical disclaimer (use everywhere)

> AIOU Coaching means **All-in-One University Coaching**. We are an independent study
> platform and are **not affiliated with, endorsed by, or connected to any university**,
> including Allama Iqbal Open University. Course codes, syllabi and references are used
> for educational purposes only.

Short footer form:

> AIOU = All-in-One University Coaching · Independent platform · Not affiliated with any university.

---

## 4. Naming and copy rules

| Do | Don't |
|---|---|
| "AIOU Coaching (All-in-One University)" on first use in a document | Assume the reader knows AIOU = Allama Iqbal Open University |
| "any university", "your university", "local and global universities" | "AIOU students" when you mean one specific institution |
| Keep institution-specific course codes as data (e.g. `5418`, `AIOU1413`) — they identify a course, not the brand | Rename course codes or seed data to fit the brand |
| Name a university only as a *customer segment* ("students at X") | Imply partnership, endorsement or affiliation |
| "coaching", "guided study", "feedback" | "assignment writing", "we do your work", "guaranteed grades" |

**Course codes / seed data:** platform data (course codes like `5418`, `AIOU1413`,
`9381`, programme names, university names in seeds) stays as-is. Those strings identify
real courses at real institutions; the rebrand is about what the *brand* means, not
about rewriting institutional data.

---

## 5. What changes where

| Surface | Change |
|---|---|
| `README.md`, `AGENTS.md` | State the definition in the opening lines |
| `pitch/` (deck, one-pager, emails, press kit, legal) | Tagline → All-in-One University; disclaimers → any-university form |
| `lms/`, `mobile/`, `app/` UI copy | Onboarding asks "which university?" and accepts any institution + LMS |
| Marketing/Blogger content | Keyword set widens from one university to "assignment help", "<university> assignment help", "LMS assignment coaching" |
| SEO | Build per-university landing pages from `docs/UNIVERSITY-TARGETS.md`; one page per institution, never implying affiliation |
| Support/agent prompts | Handle any university, any LMS, any programme code format |
| Course code seeds | Unchanged |

---

## 6. Compliance rules (unchanged in spirit, wider in scope)

1. Never claim or imply affiliation with any university — including by using a
   university's logo, colours-as-identity, or domain-like naming.
2. AssignmentAgent returns **outlines only** (HEC/institutional academic-integrity).
3. Admin access only via server-side claims (`public.is_admin()`).
4. No student PII in logs; no PII committed to the repo.
5. Course-code aware, but not institution-exclusive: the same agent must handle
   `5418`, `CS-201`, `MBA-501`, `AIUO1413` and free-text course names.

---

## 7. Open decisions

- Whether the legal entity stays "AIOU Coaching (Private Limited)" or adds
  "All-in-One University" as a trading style — needs counsel and SECP filing review.
- Whether the domain `aioucoaching.pk` remains (yes, for now; it is brand shorthand,
  not a reference to Allama Iqbal Open University).
- Whether to publish a public glossary line ("AIOU stands for All-in-One University")
  on the website footer — recommended.
