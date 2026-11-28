# Implementation status

_Last updated: 2026-11-29_

## Delivered in source

- Standalone responsive dashboard preview.
- Student/staff directory demo flows.
- Attendance workspace distinguishing daily QR events from class attendance.
- Academic approval queue with the required three-step workflow represented in the UI.
- Manual fee/receipt register preview.
- Initial PostgreSQL schema and RLS policy migration source.
- Setup and safety notes.

## Not yet production-enabled

- No separate Supabase project has been created or selected.
- Migration has not been applied to any database.
- No real Auth users or role claims have been provisioned.
- UI remains demo-only and is not connected to Supabase.
- QR scanner/device validation Edge Function is not implemented.
- Approval/version enforcement needs transactional database functions and tests before publication.
- Payment allocation/reversal totals need database-level transactional enforcement.
- No biometric/camera attendance exists.

## Required before real student data

1. Resolve the ER diagram's open questions and review the migration with the college's operational owner.
2. Create the separate Supabase project in the intended organization/region.
3. Add test accounts for all seven roles and verify isolation with RLS tests.
4. Implement secure server-side actions for QR scan validation, payment posting/reversal, and academic approvals.
5. Connect the frontend to Auth and the database, then test mobile, accessibility, and all role journeys.
6. Back up and verify restore, audit retention, privacy notice, data retention, and incident response.

**No production system or existing AIOU Coaching LMS was modified.**
