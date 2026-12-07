type Stat = { label: string; value: string | number; tone?: string };

export default function PortalHome({
  title,
  subtitle,
  stats,
}: {
  title: string;
  subtitle: string;
  stats: Stat[];
}) {
  const today = new Intl.DateTimeFormat("en-PK", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="cms-page">
      <section className="cms-hero">
        <div>
          <p className="cms-eyebrow">College workspace</p>
          <h1>{title}</h1>
          <p>{subtitle}. A clear view of the records and activity that need your attention today.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
            <span className="cms-hero-badge">
              <i aria-hidden="true" />
              Live workspace
            </span>
            <span className="cms-hero-badge">{today}</span>
          </div>
        </div>
        <div
          aria-hidden="true"
          style={{
            display: "grid",
            width: 92,
            height: 92,
            placeItems: "center",
            border: "1px solid rgba(255,255,255,.16)",
            borderRadius: 26,
            background: "rgba(255,255,255,.05)",
            color: "#ffb181",
            fontFamily: "var(--font-display)",
            fontSize: 36,
            fontWeight: 800,
            letterSpacing: "-0.06em",
          }}
        >
          CMS
        </div>
      </section>

      <section className="cms-stats" aria-label="Workspace totals">
        {stats.map((stat, index) => (
          <article className="cms-stat" key={stat.label}>
            <span className="cms-stat-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="cms-stat-label">{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </section>
    </div>
  );
}
