/* Persistent, accessible appearance preference. No account or network data is used. */
(() => {
  const key = "aio-coaching-study-theme";
  const root = document.body;
  if (!root) return;
  let saved = "";
  try { saved = localStorage.getItem(key) || ""; } catch (_) {}
  const apply = theme => {
    const value = theme === "dark" ? "dark" : "light";
    root.dataset.theme = value;\n    document.documentElement.style.colorScheme = value;
    const toggle = document.querySelector("[data-theme-toggle]");
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(value === "dark"));
      toggle.setAttribute("aria-label", value === "dark" ? "Switch to light mode" : "Switch to dark mode");
      toggle.innerHTML = (value === "dark" ? "☀" : "◐") + '<span class="theme-label">' + (value === "dark" ? "Light mode" : "Dark mode") + '</span>';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = value === "dark" ? "#171615" : "#f67938";
  };
  apply(saved === "dark" ? "dark" : "light");
  document.addEventListener("click", event => {
    const toggle = event.target.closest("[data-theme-toggle]");
    if (!toggle) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem(key, next); } catch (_) {}
  });
})();
