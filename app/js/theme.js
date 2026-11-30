/* Theme preference: light, dark or match the device, plus an accent colour. */

const THEME_KEY = 'cms.theme';
const ACCENT_KEY = 'cms.accent';

export const THEMES = ['system', 'light', 'dark'];
export const ACCENTS = ['green', 'blue', 'violet', 'amber'];

const read = (key, fallback, allowed) => {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
};

export const prefs = () => ({
  theme: read(THEME_KEY, 'system', THEMES),
  accent: read(ACCENT_KEY, 'green', ACCENTS),
});

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function apply() {
  const { theme, accent } = prefs();
  const dark = theme === 'dark' || (theme === 'system' && prefersDark());
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.accent = accent;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0e1512' : '#f6f7f9';
}

export function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  apply();
}

export function setAccent(accent) {
  localStorage.setItem(ACCENT_KEY, accent);
  apply();
}

export function watchSystemTheme() {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (prefs().theme === 'system') apply();
  });
}
