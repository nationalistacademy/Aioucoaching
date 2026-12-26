import ToolCard from '../components/ToolCard.jsx';
import { TOOLS } from '../data/tools.js';

export default function Home() {
  const featured = TOOLS.filter((t) => ['studio.html', 'guess-paper.html', 'matric-to-master.html'].includes(t.file));
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Free study tools for AIOU students</h1>
          <p className="lead">Plan your semester, prepare for exams and organise your assignments with simple, fast tools that work on any phone.</p>
          <p><a className="btn" href="#/tools">Browse all tools</a></p>
        </div>
      </section>
      <section className="container section" aria-labelledby="feat">
        <h2 id="feat">Popular tools</h2>
        <div className="grid">{featured.map((t) => <ToolCard key={t.file} tool={t} />)}</div>
      </section>
    </>
  );
}
