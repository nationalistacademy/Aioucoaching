# Documents: deletion, archival and retention workflow

_Status: review point prepared for PR #98. Not applied to staging or production._

## Is the permanent DELETE restriction intentional?

Yes, by design, for every signed-in CMS client role, including Admin and Principal:

- `cms/supabase/migrations/20261220000000_documents.sql` gives `authenticated` only `SELECT`, `INSERT` and `UPDATE` on `public.documents`. There is no `DELETE` grant.
- There is no `DELETE` policy on `public.documents`. Row-level security therefore refuses every client delete, even for Admin and Principal (confirmed in the local throwaway harness: `permission denied for table documents`).
- This matches the existing CMS rule used for finance and audit records: rows are archived or reversed, never deleted by client users.
- The CMS Documents panel has no Delete button. It offers Publish and Archive only.

**Owner sign-off needed:** the repository owner should explicitly confirm this permanent-delete rule for document metadata before the migration is applied to staging or live. If the owner wants a hard-delete path later, it must be a new reviewed migration, not a UI change.

## Approved archival workflow (proposed, pending owner confirmation)

| Step | Who | Action | Result |
|---|---|---|---|
| 1 | Teacher or Coordinator | Save a document | `status = draft`; visible to staff only until published |
| 2 | Teacher or Coordinator | Archive a draft | `status = archived`; row and audit entry kept |
| 3 | Admin or Principal | Publish a draft | `status = published`; `published_at` set automatically; students/parents can read it if visibility is `students` or `public` |
| 4 | Admin or Principal | Archive a published document | `status = archived`; no longer visible to students/parents, row and audit entry kept |
| 5 | Admin or Principal | Re-publish an archived document | `status = published`; same row is reused; no new row is created |

- Archiving keeps the row, its history and its audit trail. It does not delete file bytes in storage.
- Private storage files linked by `storage_path` need a separate, approved cleanup process. Archiving a metadata row does not remove the file.
- `uploaded_by` cannot be changed after insert. A second apply of the migration is safe and keeps existing rows.

## Audit trail

- Every insert and update on `public.documents` writes an `audit_log` row through the shared `private.fn_audit_row()` trigger. Actor, document ID, action (`insert`/`update`) and timestamp are recorded.
- The prepared, unapplied migration `cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql` fixes the shared `private.fn_audit_row()` so UPDATE audit rows record the old row in `before` and the new row in `after`. Local tests then show draft → published, published → archived and archived → published correctly, with the right actor, document ID and timestamp (`cms/supabase/tests/documents_rls_evidence.md`).
- Publish, archive and re-publish are still written as `action = 'update'`; distinct action labels are not changed by this fix.
- Unauthorized update attempts change 0 rows and add no audit rows. Rollback preserves existing audit rows.
- Both migrations are unapplied. The audit fix affects all audited tables and needs its own approval step.

## Storage access

`storage_path` is metadata only. No private Storage bucket or `storage.objects` policy is defined in the repository. Do not upload private documents through `storage_path` until a separate storage security design is approved.

## Retention periods

No automatic deletion or purge job exists, and no retention period has been approved. The owner must decide and record retention periods (for example, how long archived document metadata and private files are kept after a course ends) before any purge automation is added. Any legal review of retention should be handled separately; this note is not legal advice.

## Rollback

`cms/supabase/tests/documents_rollback.sql` drops only the objects added by this migration:

```sql
begin;
drop table if exists public.documents cascade;
drop function if exists private.fn_documents_before_write();
commit;
```

- Dropping `public.documents` removes its indexes, three triggers and three policies.
- Earlier CMS tables and audit rows are not changed.
- Rollback removes document metadata. Export any rows you need to keep before running it.
- The local harness runs migrate → re-apply → rollback → re-apply on the throwaway database and checks the results.
