/* Shell: routing, session gate, flash messages, navigation state. */

import * as api from './data.js';
import { views, titles, esc } from './views.js';

const routes = Object.keys(views);
const viewEl = document.getElementById('view');
const flashEl = document.getElementById('flash');
const titleEl = document.getElementById('page-title');
const subEl = document.getElementById('page-sub');
const roleEl = document.getElementById('role-chip');
const avatarEl = document.getElementById('avatar');
const modeEl = document.getElementById('mode-line');
const signOutBtn = document.getElementById('sign-out');
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menu-toggle');

let flashTimer = null;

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
  document.title = `${title} — AIOU Coaching`;
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.view === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const role = api.role();
  roleEl.textContent = role;
  avatarEl.textContent = (role || 'A').slice(0, 1).toUpperCase();
  const session = api.getSession();
  if (session.mode === 'demo') {
    modeEl.textContent = 'Demo mode · sample data stays in this browser';
    signOutBtn.hidden = true;
  } else {
    const host = (api.readConfig().url || '').replace(/^https?:\/\//, '');
    modeEl.textContent = session.token ? `Live · ${host}` : `Not signed in · ${host}`;
    signOutBtn.hidden = !session.token;
  }
}

function loginView() {
  const session = api.getSession();
  const live = session.mode === 'live';
  viewEl.innerHTML = `
    <div class="login-wrap">
      <div class="card">
        <div class="login-brand">
          <span class="brand-mark" aria-hidden="true">A</span>
          <div><strong>AIOU Coaching</strong><br><span class="muted" style="font-size:12.5px">College workspace</span></div>
        </div>
        <h2 style="margin-top:10px">${live ? 'Sign in' : 'Open the demo workspace'}</h2>
        <p class="sub">${live ? 'Use the staff account from your Supabase project.' : 'Nine students, three classes, fees, attendance and results — seeded locally. No keys needed.'}</p>
        <form id="login-form" class="stack">
          ${live ? `
          <div class="field"><label for="l-email">Email</label><input id="l-email" type="email" autocomplete="username" required></div>
          <div class="field"><label for="l-pass">Password</label><input id="l-pass" type="password" autocomplete="current-password" required></div>` : ''}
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
    btn.disabled = true;
    try {
      await api.signIn({
        email: live ? document.getElementById('l-email').value : 'demo@aioucoaching.local',
        password: live ? document.getElementById('l-pass').value : 'demo',
      });
      await render();
    } catch (err) {
      flash(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

async function render() {
  const route = currentRoute();
  const session = api.getSession();
  setChrome(route);
  sidebar.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');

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
      <p class="muted" style="font-size:12.5px">In live mode this usually means the <code>college</code> schema is not exposed in Settings → API, or the signed-in role has no policy for this table.</p>
      <div class="actions"><button class="btn secondary" id="retry">Try again</button><a class="btn" href="#/settings">Open settings</a></div></div>`;
    document.getElementById('retry')?.addEventListener('click', render);
  }
}

window.addEventListener('hashchange', render);

window.addEventListener('app:flash', (e) => flash(e.detail.text, e.detail.tone));
window.addEventListener('app:rerender', () => render());

menuBtn.addEventListener('click', () => {
  const open = sidebar.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});

signOutBtn.addEventListener('click', async () => {
  await api.signOut();
  await render();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.focus();
  }
});

render();
