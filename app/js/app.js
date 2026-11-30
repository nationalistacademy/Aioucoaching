/* Shell: routing, session gate, flash messages, navigation state. */

import * as api from './data.js';
import { views, titles, esc } from './views.js';
import { apply as applyTheme, watchSystemTheme } from './theme.js';

applyTheme();
watchSystemTheme();

const routes = Object.keys(views);
const viewEl = document.getElementById('view');
const flashEl = document.getElementById('flash');
const titleEl = document.getElementById('page-title');
const subEl = document.getElementById('page-sub');
const roleEl = document.getElementById('role-chip');
const avatarEl = document.getElementById('avatar');
const modeEl = document.getElementById('mode-line');
const bannerEl = document.getElementById('mode-banner');
const signOutBtn = document.getElementById('sign-out');
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menu-toggle');
const scrim = document.getElementById('scrim');
const mainEl = document.getElementById('main');

let flashTimer = null;
const mobileQuery = window.matchMedia('(max-width: 900px)');

function setDrawer(open, restoreFocus = false) {
  sidebar.classList.toggle('open', open);
  // The drawer is only visually off-screen when closed, so keep its links out of
  // the tab order — and out of the accessibility tree — until it is opened.
  sidebar.inert = mobileQuery.matches && !open;
  scrim.hidden = !(open && mobileQuery.matches);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  if (open) {
    sidebar.querySelector('a[href], button:not([disabled])')?.focus();
  } else if (restoreFocus) {
    menuBtn.focus();
  }
}

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  return routes.includes(hash) ? hash : 'dashboard';
}

function flash(text, tone = 'ok') {
  clearTimeout(flashTimer);
  flashEl.textContent = text;
  flashEl.className = 'notice' + (tone === 'ok' ? '' : ' ' + tone);
  flashEl.hidden = false;
  flashTimer = setTimeout(() => { flashEl.hidden = true; }, 6000);
}

function setChrome(route) {
  const [title, sub] = titles[route] || ['Workspace', ''];
  titleEl.textContent = title;
  subEl.textContent = sub;
  document.title = `${title} — Coaching Management System`;
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.view === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const role = api.role();
  roleEl.textContent = role;
  avatarEl.textContent = (role || 'A').slice(0, 1).toUpperCase();
  const session = api.getSession();
  const host = (api.readConfig().url || '').replace(/^https?:\/\//, '');
  if (session.mode === 'demo') {
    modeEl.textContent = 'Demo mode · sample data stays in this browser';
    signOutBtn.hidden = true;
    bannerEl.className = 'mode-banner warn';
    bannerEl.innerHTML = '<strong>Demo mode</strong> — sample records in this browser only; nothing is sent to a server. <a href="#/settings">Connect a project</a> to work with real data.';
  } else if (session.token) {
    modeEl.textContent = `Live · ${host}`;
    signOutBtn.hidden = false;
    bannerEl.className = 'mode-banner live';
    bannerEl.innerHTML = `<strong>Live data</strong> — changes are saved to <span class="mono">${esc(host)}</span> as ${esc(session.email || 'the signed-in user')}.`;
  } else {
    modeEl.textContent = `Not signed in · ${host}`;
    signOutBtn.hidden = true;
    bannerEl.className = 'mode-banner live';
    bannerEl.innerHTML = `<strong>Live mode, not signed in</strong> — <span class="mono">${esc(host)}</span>. Sign in to read or change records.`;
  }
  bannerEl.hidden = false;
}

function loginView() {
  const session = api.getSession();
  const live = session.mode === 'live';
  titleEl.textContent = live ? 'Sign in' : 'Demo workspace';
  subEl.textContent = live ? 'Staff account for this Supabase project.' : 'Sample workspace data in this browser.';
  document.title = `${titleEl.textContent} — Coaching Management System`;
  viewEl.innerHTML = `
    <div class="login-wrap">
      <div class="card">
        <div class="login-brand">
          <span class="brand-mark" aria-hidden="true">C</span>
          <div><strong translate="no">Coaching Management System</strong><br><span class="muted" style="font-size:12.5px">Powered by Nationalist Academy</span></div>
        </div>
        <h2 style="margin-top:10px">${live ? 'Sign in' : 'Open the demo workspace'}</h2>
        <p class="sub">${live ? 'Use the staff account from your Supabase project.' : '9 students, 3 classes, fees, attendance and results — seeded locally. No keys needed.'}</p>
        <form id="login-form" class="stack">
          ${live ? `
          <div class="field"><label for="l-email">Email</label><input id="l-email" name="email" type="email" autocomplete="username" spellcheck="false" required></div>
          <div class="field"><label for="l-pass">Password</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>` : ''}
          <p id="login-error" class="notice error" role="alert" hidden></p>
          <button class="btn" type="submit">${live ? 'Sign in' : 'Enter demo'}</button>
        </form>
        <div class="sep"></div>
        <p class="muted" style="font-size:12.5px;margin:0">
          ${live ? 'Connecting to a different project? Use <a href="#/settings">Settings</a>.' : 'Connect your Supabase project in <a href="#/settings">Settings</a> to run against live data.'}
        </p>
      </div>
    </div>`;

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    const errEl = document.getElementById('login-error');
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = live ? 'Signing in…' : 'Opening…';
    errEl.hidden = true;
    try {
      await api.signIn({
        email: live ? document.getElementById('l-email').value : 'demo@cms.local',
        password: live ? document.getElementById('l-pass').value : 'demo',
      });
      await render();
    } catch (err) {
      errEl.hidden = false;
      errEl.textContent = err.message;
      document.getElementById('l-email')?.focus();
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });
}

async function render() {
  const route = currentRoute();
  const session = api.getSession();
  setChrome(route);
  setDrawer(false);

  if (session.mode === 'live' && !session.token) {
    loginView();
    return;
  }

  if (route === 'settings') {
    // Settings must stay reachable in both modes so a connection can be fixed.
    viewEl.innerHTML = '';
    await views.settings(viewEl);
    return;
  }

  viewEl.innerHTML = '<p class="empty">Loading…</p>';
  try {
    await views[route](viewEl);
  } catch (err) {
    viewEl.innerHTML = `<div class="card"><h2>This view could not load</h2>
      <p class="sub">${esc(err.message)}</p>
      <p class="muted" style="font-size:12.5px">In live mode this usually means the database schema is not exposed in Settings → API, or the signed-in role has no policy for this table.</p>
      <div class="actions"><button class="btn secondary" id="retry">Try again</button><a class="btn" href="#/settings">Open settings</a></div></div>`;
    document.getElementById('retry')?.addEventListener('click', render);
  }
}

window.addEventListener('hashchange', async () => {
  await render();
  mainEl.focus({ preventScroll: true });
});

window.addEventListener('app:flash', (e) => flash(e.detail.text, e.detail.tone));
window.addEventListener('app:rerender', () => render());

menuBtn.addEventListener('click', () => setDrawer(!sidebar.classList.contains('open'), true));
scrim.addEventListener('click', () => setDrawer(false, true));
mobileQuery.addEventListener('change', () => setDrawer(false));

signOutBtn.addEventListener('click', async () => {
  await api.signOut();
  await render();
});

document.addEventListener('keydown', (e) => {
  if (!sidebar.classList.contains('open')) return;
  if (e.key === 'Escape') {
    setDrawer(false, true);
    return;
  }
  if (e.key !== 'Tab') return;
  const items = [...sidebar.querySelectorAll('a[href], button:not([disabled])')]
    .filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const inside = sidebar.contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
    e.preventDefault();
    first.focus();
  }
});

render();
