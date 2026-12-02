# Phase 2 — Coaching batch management

## Scope delivered

- Dedicated Coaching Batches navigation and workspace for administration roles.
- Create and edit batches using the existing `academic_batches` table.
- Filter the directory by session and lifecycle status.
- Select the programme and its active study groups.
- Validate the start/end date range in the browser and preserve existing enrolments.
- Read-only directory access for receptionists; create/edit controls are hidden from that role.
- No batch deletion and no destructive schema changes.

## Authorization

The CMS reads the existing `get_my_access_context` response. The database remains authoritative: existing RLS policies permit batch creation and updates for admin, principal and coordinator roles, and restrict batch visibility according to role/enrolment. UI hiding is convenience only, not the security boundary.

## Existing schema

This phase reuses:
- `academic_sessions`
- `classes` (displayed as programmes)
- `sections` (displayed as study groups)
- `academic_batches`

The existing database has RLS enabled for these tables. No migration is needed for this UI enhancement.

## Validation status

- Static source review against current CMS implementation.
- CI preview checks are expected to run after the PR is opened.
- Live CRUD should be smoke-tested with separate admin, principal/coordinator and receptionist accounts before merging.
- No production database writes or production deployment are performed by this change.
