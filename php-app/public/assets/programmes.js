(() => {
  const root = document.getElementById('programmes');
  if (!root || !window.React || !window.ReactDOM) return;
  const h = React.createElement;
  const items = JSON.parse(root.dataset.items);
  function Programmes() {
    const [query, setQuery] = React.useState('');
    const q = query.trim().toLowerCase();
    const found = items.filter((p) => p.label.toLowerCase().includes(q));
    return h(React.Fragment, null,
      h('input', { type: 'search', value: query, placeholder: 'Search programme', 'aria-label': 'Search programme', onChange: (ev) => setQuery(ev.target.value) }),
      found.length
        ? h('ul', { className: 'grid' }, found.map((p) => h('li', { key: p.url }, h('a', { href: p.url }, p.label))))
        : h('p', null, 'No programme matches. Try a shorter word.'));
  }
  ReactDOM.createRoot(root).render(h(Programmes));
})();
