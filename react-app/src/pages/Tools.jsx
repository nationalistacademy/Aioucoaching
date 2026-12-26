import { useMemo, useState } from 'react';
import ToolCard from '../components/ToolCard.jsx';
import { TOOLS, CATEGORIES } from '../data/tools.js';

export default function Tools() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) => (category === 'All' || t.category === category) && (!q || t.title.toLowerCase().includes(q)));
  }, [query, category]);

  return (
    <section className="container section" aria-labelledby="tt">
      <h1 id="tt">Study tools</h1>
      <div className="filters">
        <label className="sr" htmlFor="q">Search tools</label>
        <input id="q" type="search" placeholder="Search tools…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="chips" role="group" aria-label="Filter by category">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
      </div>
      <p className="muted" role="status">{results.length} tool{results.length === 1 ? '' : 's'} found</p>
      <div className="grid">{results.map((t) => <ToolCard key={t.file} tool={t} />)}</div>
    </section>
  );
}
