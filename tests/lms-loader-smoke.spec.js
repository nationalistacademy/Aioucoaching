// LMS loader smoke tests.
//
// These cover the two ways the LMS pages were silently broken and must never
// break again:
//   1. a page script that is rejected (it leaves the page on "Loading…" forever),
//   2. the Supabase SDK failing to load because of a CDN change.
//
// Nothing here waits on the wall clock. The page's own boot signal and the
// loader's promise tell us when a page is ready, and the watchdog's 4s timer is
// advanced with Playwright's fake clock instead of being slept through.
//
// Every test stubs *.supabase.co with responses shaped like the real endpoints,
// so the suite never touches the real project and never feeds the SDK a body it
// could never actually receive. The Supabase CDN itself is intentionally NOT
// stubbed in the page tests: if the pinned build stops being served, that is a
// real outage we want the suite to report.

const { test, expect } = require('@playwright/test');
const { setTimeout: delay } = require('node:timers/promises');

const PAGES = [
  'dashboard.html',
  'admin.html',
  'course.html',
  'lesson.html',
  'quiz.html',
  'quiz-result.html',
  'reset-password.html',
  'signin-signup.html',
  'onboarding.html'
];

const PINNED_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0';
const PINNED_SDK_ESM = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
const SUPABASE_URL = /^https:\/\/[a-z0-9]+\.supabase\.co\//;
const WATCHDOG_MS = 4000;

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

/**
 * Evaluates in the page, retrying while a redirect is in flight. Retries are
 * driven from Node, so this also works while the page clock is faked.
 */
async function evaluateStable(page, fn, timeout = 15000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    try {
      return await page.evaluate(fn);
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await delay(50);
    }
  }
}

function json(route, status, body) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/**
 * Keeps the suite off the real backend, answering each Supabase endpoint with
 * the shape it really returns: PostgREST lists with [], auth failures with an
 * auth error body, storage/functions with an object.
 */
async function stubSupabase(page, seen = []) {
  await page.route(SUPABASE_URL, (route) => {
    const { pathname } = new URL(route.request().url());
    seen.push(`${route.request().method()} ${pathname}`);
    if (pathname.startsWith('/rest/v1/')) return json(route, 200, []);
    if (pathname.startsWith('/auth/v1/user')) {
      return json(route, 401, { code: 401, msg: 'invalid claim: missing sub claim' });
    }
    if (pathname.startsWith('/auth/v1/')) {
      return json(route, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
    }
    if (pathname.startsWith('/storage/v1/')) return json(route, 200, {});
    if (pathname.startsWith('/functions/v1/')) return json(route, 200, {});
    return json(route, 404, { message: `smoke test has no stub for ${pathname}` });
  });
  return seen;
}

/**
 * Deterministic "the page booted" gate. Every page sets AIOU_PAGE_READY
 * synchronously and then awaits AIOU_SUPABASE_READY, so resolving that promise
 * replaces a fixed settle delay.
 */
async function waitForLoaderSettled(page) {
  await expect
    .poll(() => evaluateStable(page, () => window.AIOU_PAGE_READY === true), { timeout: 15000 })
    .toBe(true);
  await expect
    .poll(() => evaluateStable(page, () => Promise.resolve(window.AIOU_SUPABASE_READY).then(() => true)), {
      timeout: 15000
    })
    .toBe(true);
  // One macrotask for the page's own `await` continuation. No wall-clock guess.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

function readState(page) {
  return evaluateStable(page, () => ({
    errors: window.__smokeErrors,
    banner: (document.getElementById('aiouBootBanner') || {}).textContent || null,
    sdkError: window.AIOU_SUPABASE_ERROR ? String(window.AIOU_SUPABASE_ERROR) : null,
    client: Boolean(window.AIOU_SUPABASE),
    sdkSources: [...document.scripts].map((s) => s.src).filter((src) => src.includes('@supabase/supabase-js'))
  }));
}

function readBanner(page) {
  return evaluateStable(page, () => {
    const el = document.getElementById('aiouBootBanner');
    return el ? { role: el.getAttribute('role'), text: el.textContent } : null;
  });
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
      await stubSupabase(page);

      await page.goto(`/lms/${pageName}`);
      await waitForLoaderSettled(page);

      const state = await readState(page);

      expect(state.errors).toEqual([]);
      expect(state.banner).toBeNull();
      expect(state.sdkError).toBeNull();
      expect(state.client).toBe(true);
      expect(state.sdkSources, 'every page must load the pinned SDK build').toEqual([PINNED_SDK]);

      // Signed-out pages redirect to sign-in; either way the landing page ran.
      expect(await evaluateStable(page, () => window.AIOU_PAGE_READY === true)).toBe(true);
    });
  }
});

test.describe('CDN failure handling', () => {
  test('slow ES-module fallback does not trip the dead-script watchdog', async ({ page }) => {
    await captureUncaught(page);
    await stubSupabase(page);
    await page.route(PINNED_SDK, (route) => route.abort());

    let releaseFallback;
    const gate = new Promise((resolve) => {
      releaseFallback = resolve;
    });
    let fallbackRequested = false;
    await page.route(PINNED_SDK_ESM, async (route) => {
      fallbackRequested = true;
      await gate;
      await route.abort();
    });

    // Advance the loader's 4s watchdog ourselves instead of sleeping past it.
    await page.clock.install();
    await page.goto('/lms/reset-password.html');

    await expect
      .poll(() => evaluateStable(page, () => window.AIOU_PAGE_READY === true), { timeout: 15000 })
      .toBe(true);
    // Deterministic: the loader is now blocked on the ES-module import.
    await expect.poll(() => fallbackRequested, { timeout: 15000 }).toBe(true);

    await page.clock.fastForward(WATCHDOG_MS + 2000);

    const pending = await evaluateStable(page, () => ({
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
      .poll(async () => (await readBanner(page))?.text || '', { timeout: 15000 })
      .toContain('login service load nahi hua');

    expect((await readBanner(page)).role).toBe('alert');
  });

  test('blocked UMD build falls back to the ES module', async ({ page }) => {
    await captureUncaught(page);
    await stubSupabase(page);
    await page.route(PINNED_SDK, (route) => route.abort());
    await page.route(PINNED_SDK_ESM, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: STUB_SDK_MODULE })
    );

    await page.goto('/lms/reset-password.html');

    await expect
      .poll(() => evaluateStable(page, () => Boolean(window.AIOU_SUPABASE)), { timeout: 15000 })
      .toBe(true);

    const state = await evaluateStable(page, () => ({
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
    await stubSupabase(page);
    // Makes the page unable to report that its script ran, which is what a
    // rejected (SyntaxError) script looks like from the loader's point of view.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'AIOU_PAGE_READY', {
        value: false,
        writable: false,
        configurable: false
      });
    });

    await page.clock.install();
    await page.goto('/lms/course.html');
    // No sleep: jump straight past the watchdog's deadline.
    await page.clock.fastForward(WATCHDOG_MS + 1000);

    await expect.poll(async () => (await readBanner(page))?.role || '', { timeout: 15000 }).toBe('alert');
    expect((await readBanner(page)).text).toContain('script start nahi hua');
  });
});
