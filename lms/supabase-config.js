// Public Supabase client configuration for AIOU Coaching LMS.
// Never put service_role or secret keys in this file.
window.AIOU_SUPABASE_URL = 'https://ktmeipbspavgvgecqzwg.supabase.co';
window.AIOU_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_00dzPH2n-GoZmD-Z-A0QCg_jwZprO7D';

// Create a single shared Supabase client once the SDK is available so that
// every module/page reuses the same auth session and storage (avoids
// redundant clients and duplicate auth round-trips).
if (window.supabase && typeof window.supabase.createClient === 'function') {
  window.AIOU_SUPABASE = window.supabase.createClient(window.AIOU_SUPABASE_URL, window.AIOU_SUPABASE_PUBLISHABLE_KEY, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
}