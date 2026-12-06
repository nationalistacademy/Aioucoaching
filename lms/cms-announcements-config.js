// Public, browser-safe access to the CMS announcements feed.
// This key is publishable and is protected by the CMS database RLS policies.
window.AIOU_CMS_ANNOUNCEMENTS_URL = 'https://rumigitmputjpemgwpza.supabase.co';
window.AIOU_CMS_ANNOUNCEMENTS_KEY = 'sb_publishable_FHbAlYL6Ex8hU_pbZv0zhA_ubJfzarG';

// The LMS only queries the feed when the relation exists. `public_announcements`
// is created by cms/migrations/20261206000000_create_public_announcements.sql,
// which was applied to the CMS project on 2026-12-06, so the feed is live. If the
// table is ever dropped, set this back to false: querying a missing relation only
// produces a 404 in every student's console.
window.AIOU_CMS_ANNOUNCEMENTS_ENABLED = true;
