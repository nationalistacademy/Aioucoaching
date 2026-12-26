export default function ToolCard({ tool }) {
  return (
    <article className="card">
      <span className="tag">{tool.category}</span>
      <h3>{tool.title}</h3>
      <a className="btn" href={`/tools/${tool.file}`}>
        Open tool<span className="sr"> — {tool.title}</span>
      </a>
    </article>
  );
}
