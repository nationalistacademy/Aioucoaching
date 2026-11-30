# Premium Student Dashboard — Design System

## Purpose

Upgrade the existing AIOU Coaching LMS student dashboard into a premium, responsive student experience without replacing the LMS, CMS, Supabase projects, authentication, student data, or existing learning workflows.

## Locked design decisions

- Overall design: Premium Digital University Experience
- Theme: Light, Dark, and System preference
- Navigation: Desktop sidebar; mobile bottom navigation
- Language: English and Urdu, with LTR/RTL support
- Brand accent: AIOU Coaching orange (#F67938)
- Primary dark brand: Navy (#17243A)
- Light canvas: #F4F6FA
- Dark canvas: #101827
- Existing CMS and LMS projects remain authoritative

## Layout

### Desktop

- Fixed dark navy sidebar for the student navigation.
- Top header with authenticated student identity, theme toggle, language toggle, and existing logout action.
- Main content area with a welcome overview, existing academic summary values, and current student data sections.
- Content grids collapse as available width decreases.

### Mobile

- Hide the desktop sidebar.
- Show a fixed five-destination bottom navigation: Home, Courses, Schedule, Tasks, Profile.
- Reserve page bottom space for the navigation and device safe area.
- Use single-column cards at narrow widths; avoid horizontal overflow.
- Keep all interactive controls comfortably touchable and keyboard focus visible.

## Theme tokens

| Token | Light | Dark |
|---|---|---|
| Background | #F4F6FA | #101827 |
| Surface | #FFFFFF | #1B2637 |
| Soft surface | #F8FAFC | #222F42 |
| Text | #17243A | #F2F5FA |
| Muted text | #64748B | #A8B5C7 |
| Border | #E7EBF1 | #334155 |
| Brand | #F67938 | #FF8B4D |
| Brand soft | #FFF1E8 | #3D2B25 |

Theme preference is stored locally. System mode follows the operating system preference. Theme is presentation-only and does not alter student records.

## Language and direction

- English uses LTR.
- Urdu uses RTL.
- Navigation, primary headings, overview labels, common status labels, date and number formatting, and empty states support language switching.
- Academic content supplied by CMS/LMS is shown as stored; language preference must not rewrite source records.
- Preference is stored locally and must never be used as an authorization signal.

## Existing data and DOM contracts

The dashboard keeps the existing Supabase Auth session and data reads. Existing rendering target IDs are preserved for:
- `records`
- `studyPlans`
- `submissions`
- `attendance`
- `catalogue`
- `imports`
- `cmsProfile`
- `cmsTimetable`
- `cmsAcademicHistory`
- `cmsEnrollments`
- `cmsNotifications`

Do not replace the query, access-control, identity-link, or data ownership logic as part of a visual-only change.

## Student dashboard sections

- Academic summary: existing academic record course count, record count, and recorded study time.
- Academic records and semesters.
- Study plans.
- Assignment submission history and feedback.
- Study and attendance activity.
- Published AIOU course catalogue.
- Transcript import history.
- Linked CMS student profile, timetable, academic history, approved marks, enrollments, and notifications.
- CMS identity-link prompt and integration error state.

Only values returned by the existing data sources may be displayed. Do not invent GPA, completion rates, attendance percentages, assignments, deadlines, or student counts.

## Accessibility and responsive quality

- Semantic landmarks and headings.
- Visible keyboard focus.
- Readable contrast in both themes.
- Reduced-motion preference respected.
- Theme and language controls have accessible labels.
- Responsive layout at phone, tablet, and desktop widths.
- Urdu RTL layout must be tested independently.

## Explicit non-goals

- No new CMS or LMS.
- No new Supabase project or production schema.
- No changes to authentication, RLS, or service-role handling.
- No production deployment or domain changes.
- No module replacement or removal.
- No payment, certificate, KPI, or new assignment workflow in this dashboard UI PR.
