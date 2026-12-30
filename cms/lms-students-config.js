// Browser-safe access to the separate AIOU Coaching LMS Supabase project.
// The same publishable key is already shipped in lms/supabase-config.js; it is
// safe for client use and every read below is still filtered by the LMS
// project's own Row Level Security policies (admin/teacher only).
// Never place a service_role or secret key in this file.
window.AIOU_LMS_STUDENTS_URL = 'https://tjfqkawhojobdartjoki.supabase.co';
window.AIOU_LMS_STUDENTS_KEY = 'sb_publishable_s2aZXakyUj-S-5hVZA4djQ_IZpFClWZ';
