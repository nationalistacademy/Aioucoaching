// LMS loader smoke tests.
//
// These cover the two ways the LMS pages were silently broken and must never
// break again:
//   1. a page script that is rejected (it leaves the page on "Loading…" forever),
//   2. the Supabase SDK failing to load because of a CDN change.
//
// Every test stubs out *.supabase.co so the suite never reads or writes the real
// project. The Supabase CDN itself is intentionally NOT stubbed in the page
// tests: if the pinned build stops being served, that is a real outage we want
// the suite to report.

const { test, expect } = require('@playwright/test');

const PAGES = [
  'dashboard.html',
  'admin.html',
  'course.html',
  'lesson.html',
  'quiz.html',
  'quiz-result.html',
  'reset-password.html',
  'signin-signup.html'
];

const PINNED_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0';
const PINNED_SDK_ESM = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
const SUPABASE_HOSTS = /https:\/\/[a-z0-9]+\.supabase\.co\/.*/;

/** Records uncaught errors and unhandled rejections for the landed document. */
async function captureUncaught(page) {
  await page.addInitScript(() => {
    window.__smokeErrors = [];
    window.addEventListener('error', (event) => {
      window.__smokeErrors.push(String(event.message || (event.error && event.error.message) || 'script error'));
    });
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      window.__smokeErrors.push('unhandledrejection: ' + String((reason && (reason.message || reason)) || ''));
    });
  });
}

/** Keeps the suite off the real backend: every Supabase host answers with []. */
async function offlineSupabase(page) {
  await page.route(SUPABASE_HOSTS, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  );
}

/** A stand-in for the ES module build, used only when the UMD global is blocked. */
const STUB_SDK_MODULE = `
export function createClient() {
  const empty = { data: [], error: null };
  const chain = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => chain,
    maybeSingle: async () => ({ data: null, error: null }),
    single: async () => ({ data: null, error: null }),
    insert: () => chain,
    update: () => chain,
    upsert: () => chain,
    delete: () => chain,
    then: (resolve) => Promise.resolve(empty).then(resolve)
  };
  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null })
    },
    from: () => chain,
    rpc: async () => ({ data: null, error: null })
  };
}
`;

test.describe('LMS pages on the pinned SDK', () => {
  for (const pageName of PAGES) {
    test(`${pageName} initialises without uncaught errors`, async ({ page }) => {
      await captureUncaught(page);
      await offlineSupabase(page);

      await page.goto(`/lms/${pageName}`);

      // The page's own script sets this synchronously, before it awaits the SDK.
      await expect
        .poll(() => page.evaluate(() => window.AIOU_PAGE_READY === true), { timeout: 10000 })
        .toBe(true);

      // Let async init settle so late rejections and banners are captured too.
      await page.waitForTimeout(1500);

      const state = await page.evaluate(() => ({
        errors: window.__smokeErrors,
        banner: (document.getElementById('aiouBootBanner') || {}).textContent || null,
        sdkError: window.AIOU_SUPABASE_ERROR ? String(window.AIOU_SUPABASE_ERROR) : null,
        client: Boolean(window.AIOU_SUPABASE),
        sdkSources: [...document.scripts].map((s) => s.src).filter((src) => src.includes('@supabase/supabase-js'))
      }));

      expect(state.errors).toEqual([]);
      expect(state.banner).toBeNull();
      expect(state.sdkError).toBeNull();
      expect(state.client).toBe(true);
      expect(state.sdkSources, 'every page must load the pinned SDK build').toEqual([PINNED_SDK]);

      // Signed-out pages redirect to sign-in; either way the landing page ran.
      expect(await page.evaluate(() => window.AIOU_PAGE_READY === true)).toBe(true);
    });
  }
});

test.describe('CDN failure handling', () => {
  test('slow ES-module fallback does not trip the dead-script watchdog', async ({ page }) => {
    await captureUncaught(page);
    await offlineSupabase(page);
    await page.route(PINNED_SDK, (route) => route.abort());

    let releaseFallback;
    const fallbackPending = new Promise((resolve) => { releaseFallback = resolve; });
    await page.route(PINNED_SDK_ESM, async (route) => {
      await fallbackPending;
      await route.abort();
    });

    await page.goto('/lms/reset-password.html');

    // Wait past the 4s watchdog while the SDK is still pending: a healthy page.
    await page.waitForTimeout(5500);
    const pending = await page.evaluate(() => ({
      ready: window.AIOU_PAGE_READY === true,
      banner: (document.getElementById('aiouBootBanner') || {}).textContent || null,
      client: Boolean(window.AIOU_SUPABASE)
    }));

    expect(pending.ready).toBe(true);
    expect(pending.banner, 'a slow SDK must not be reported as a dead page script').toBeNull();
    expect(pending.client).toBe(false);

    // Once the fallback really fails, the SDK banner appears instead.
    releaseFallback();
    await expect
      .poll(() => page.evaluate(() => (document.getElementById('aiouBootBanner') || {}).textContent || ''), { timeout: 8000 })
      .toContain('login service load nahi hua');
  });

  test('blocked UMD build falls back to the ES module', async ({ page }) => {
    await captureUncaught(page);
    await offlineSupabase(page);
    await page.route(PINNED_SDK, (route) => route.abort());
    await page.route(PINNED_SDK_ESM, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: STUB_SDK_MODULE })
    );

    await page.goto('/lms/reset-password.html');

    await expect
      .poll(() => page.evaluate(() => Boolean(window.AIOU_SUPABASE)), { timeout: 10000 })
      .toBe(true);

    const state = await page.evaluate(() => ({
      ready: window.AIOU_PAGE_READY === true,
      globalSdk: Boolean(window.supabase && window.supabase.createClient),
      sharedSdk: Boolean(window.AIOU_SUPABASE_SDK && window.AIOU_SUPABASE_SDK.createClient),
      sdkError: window.AIOU_SUPABASE_ERROR ? String(window.AIOU_SUPABASE_ERROR) : null,
      banner: (document.getElementById('aiouBootBanner') || {}).textContent || null,
      errors: window.__smokeErrors
    }));

    expect(state.globalSdk, 'the UMD global is blocked in this scenario').toBe(false);
    expect(state.sharedSdk).toBe(true);
    expect(state.sdkError).toBeNull();
    expect(state.banner).toBeNull();
    expect(state.ready).toBe(true);
    expect(state.errors).toEqual([]);
  });

  test('a page script that never runs raises the watchdog banner', async ({ page }) => {
    await offlineSupabase(page);
    // Makes the page unable to report that its script ran, which is what a
    // rejected (SyntaxError) script looks like from the loader's point of view.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'AIOU_PAGE_READY', {
        value: false,
        writable: false,
        configurable: false
      });
    });

    await page.goto('/lms/course.html');

    const banner = () => page.evaluate(() => {
      const el = document.getElementById('aiouBootBanner');
      return el ? { role: el.getAttribute('role'), text: el.textContent } : null;
    });

    await expect.poll(async () => (await banner())?.role || '', { timeout: 10000 }).toBe('alert');
    expect((await banner()).text).toContain('script start nahi hua');
  });
});
