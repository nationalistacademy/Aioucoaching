(() => {
  const root = document.getElementById('programmes');
  if (!root || !window.React || !window.ReactDOM) return;
  const h = React.createElement;
  const items = JSON.parse(root.dataset.items);
  function Programmes() {
    const [query, setQuery] = React.useState('');
    const found = items.filter((p) => p.toLowerCase().includes(query.toLowerCase()));
    return h(React.Fragment, null,
      h('input', { type: 'search', value: query, placeholder: 'Search programme', 'aria-label': 'Search programme', onChange: (ev) => setQuery(ev.target.value) }),
      found.length
        ? h('ul', { className: 'grid' }, found.map((p) => h('li', { key: p }, p)))
        : h('p', null, 'No programme matches. Try a shorter word.'));
  }
  ReactDOM.createRoot(root).render(h(Programmes));
})();
