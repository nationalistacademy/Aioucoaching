// Public, browser-safe access to the CMS announcements feed.
// This key is publishable and is protected by the CMS database RLS policies.
window.AIOU_CMS_ANNOUNCEMENTS_URL = 'https://rumigitmputjpemgwpza.supabase.co';
window.AIOU_CMS_ANNOUNCEMENTS_KEY = 'sb_publishable_FHbAlYL6Ex8hU_pbZv0zhA_ubJfzarG';

// The LMS only queries the feed when the relation exists. `public_announcements`
// is created by cms/migrations/20261206000000_create_public_announcements.sql;
// until that migration is applied to the CMS project, PostgREST answers 404 and
// the browser logs a failed request on every dashboard load. Set this to true
// in the same change that applies the migration.
window.AIOU_CMS_ANNOUNCEMENTS_ENABLED = false;
