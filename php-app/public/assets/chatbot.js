(() => {
  // Paste your deployed worker URL here. The button stays hidden while it is empty.
  const API = window.AIOU_CHAT_API || '';
  if (!API || window.__aiouChat) return;
  window.__aiouChat = true;
  const make = (tag, css, text) => {
    const n = document.createElement(tag);
    n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  };
  const start = () => {
    const ctl = 'font:inherit;border:1px solid #ccc;border-radius:10px;padding:9px 12px;background:#fff;color:#111';
    const box = make('div', 'position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:99999;font:14px/1.5 system-ui,sans-serif;text-align:right');
    const panel = make('div', 'width:min(340px,calc(100vw - 28px));background:#fff;color:#111;border:1px solid #ddd;border-radius:16px;padding:10px;margin-bottom:8px;text-align:left;box-shadow:0 12px 32px rgba(0,0,0,.2)');
    panel.hidden = true;
    const log = make('div', 'height:min(300px,45vh);overflow:auto');
    log.setAttribute('aria-live', 'polite');
    const row = make('div', 'display:flex;gap:6px');
    const input = make('input', ctl + ';flex:1;min-width:0');
    input.placeholder = 'Apna sawal likhein';
    input.setAttribute('aria-label', 'Apna sawal likhein');
    input.maxLength = 1000;
    const send = make('button', ctl, 'Send');
    const history = [];
    const say = (text, mine) => {
      const p = make('p', `margin:6px 0;padding:8px 10px;border-radius:10px;white-space:pre-wrap;background:${mine ? 'var(--ac,#f67938)' : '#f2f2f2'};color:${mine ? 'var(--accent-ink,#fff)' : '#111'}`, text);
      log.appendChild(p);
      log.scrollTop = log.scrollHeight;
      return p;
    };
    say('Assalam-o-Alaikum! AIOU ke baare mein poochhein. AI ghalti kar sakta hai; dates aur fees official site se confirm karein.');
    const ask = async () => {
      const q = input.value.trim();
      if (!q || send.disabled) return;
      input.value = '';
      send.disabled = true;
      say(q, true);
      history.push({ role: 'user', content: q });
      const wait = say('…');
      try {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-6) }) });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        wait.textContent = data.text;
        history.push({ role: 'assistant', content: data.text });
      } catch (e) {
        history.pop();
        wait.textContent = 'Jawab nahi aa saka. Dobara try karein ya WhatsApp 03702388998.';
      }
      send.disabled = false;
    };
    send.onclick = ask;
    input.onkeydown = (e) => { if (e.key === 'Enter') ask(); };
    const open = make('button', ctl + ';cursor:pointer', '💬 Chat');
    open.onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) input.focus(); };
    row.append(input, send);
    panel.append(log, row);
    box.append(panel, open);
    document.body.appendChild(box);
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
