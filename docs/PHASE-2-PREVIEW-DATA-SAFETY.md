# Preview data safety — Phase 2

The CMS preview uses the Supabase project configured in `cms/supabase-config.js`. Supabase preview branch creation is currently disabled for this repository integration. Do not perform test writes from the Vercel preview against real learner or operational records.

The batch manager is therefore fail-closed:
- `AIOU_CMS_BATCH_WRITES_ENABLED` defaults to `false`.
- Batch directory reads remain subject to the existing RLS policies.
- Batch create/edit controls stay hidden until a separate staging database has been provisioned and tested.
- The flag must not be enabled merely to test against production data.
- Production enablement requires explicit approval and role-specific smoke tests.

No production records or schema have been changed by this PR.
