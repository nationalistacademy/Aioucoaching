import { NavLink, Route, Routes, useLocation } from "react-router-dom";

const workspaces = [
  { to: "/", label: "Overview", short: "OV", description: "Migration foundation and product map." },
  { to: "/public", label: "Public website", short: "PB", description: "Blogger pages, posts, programmes and public resources." },
  { to: "/student", label: "Student", short: "ST", description: "Study dashboard, courses, lessons, quizzes and progress." },
  { to: "/tutor", label: "Tutor", short: "TU", description: "Assigned learners, batches, lessons and assessment review." },
  { to: "/admin", label: "Admin", short: "AD", description: "People, roles, programmes, reporting and governance." },
  { to: "/cms", label: "Coaching CMS", short: "CM", description: "Existing CMS/ERP workspace with its separate data boundary." },
  { to: "/tools", label: "Study tools", short: "TL", description: "Academic library, writing tools, practice and exports." },
];

function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Migration preview navigation">
      <a className="brand" href="/" aria-label="AIOU Coaching home">
        <span className="brand-mark">A</span>
        <span><strong>AIOU Coaching</strong><small>Learning ecosystem</small></span>
      </a>
      <p className="nav-label">WORKSPACES</p>
      <nav className="nav-list">
        {workspaces.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <span className="nav-icon" aria-hidden="true">{item.short}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="status-dot" />
        <span><strong>Migration preview</strong><small>No live data connected</small></span>
      </div>
    </aside>
  );
}

function Overview() {
  return (
    <>
      <div className="eyebrow">REACT MIGRATION · PHASE 0</div>
      <h1>One learning experience.<br /><span>Clear workspaces for everyone.</span></h1>
      <p className="lead">A shared React foundation for AIOU Coaching. Existing websites and portals remain live while each route is migrated, tested and approved.</p>
      <div className="notice"><strong>Preview only</strong><span>This shell contains no student records, authentication or live database actions.</span></div>
      <section className="workspace-grid" aria-label="Product workspaces">
        {workspaces.slice(1).map((item, index) => (
          <article className="workspace-card" key={item.to}>
            <div className="card-top"><span className="nav-icon large">{item.short}</span><span className="phase">PHASE {index + 1}</span></div>
            <h2>{item.label}</h2>
            <p>{item.description}</p>
            <NavLink className="text-link" to={item.to}>Explore workspace <span aria-hidden="true">→</span></NavLink>
          </article>
        ))}
      </section>
    </>
  );
}

function WorkspacePage() {
  const location = useLocation();
  const item = workspaces.find((entry) => entry.to === location.pathname) ?? workspaces[0];
  return (
    <section className="workspace-page">
      <div className="eyebrow">MIGRATION PREVIEW</div>
      <span className="nav-icon large">{item.short}</span>
      <h1>{item.label}</h1>
      <p className="lead">{item.description}</p>
      <div className="notice"><strong>Not migrated yet</strong><span>This route is a foundation placeholder. The current production interface remains the source of truth until feature parity and security tests pass.</span></div>
      <h2>Migration requirements</h2>
      <ul className="requirements">
        <li>Preserve existing URLs, content and supported workflows.</li>
        <li>Connect only to the owning backend and its existing authorization rules.</li>
        <li>Verify mobile, keyboard, accessibility and Urdu/RTL behaviour.</li>
        <li>Pass feature-specific regression and access-isolation tests.</li>
      </ul>
    </section>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Sidebar />
      <main className="main-area" id="main-content">
        <header className="topbar">
          <div><span className="topbar-kicker">NATIONALIST ACADEMY</span><strong>Student-first digital campus</strong></div>
          <span className="preview-pill"><span className="status-dot" /> Preview environment</span>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="*" element={<WorkspacePage />} />
          </Routes>
          <footer className="footer"><span>© AIOU Coaching</span><span>Independent study support · Not affiliated with AIOU</span></footer>
        </div>
      </main>
    </div>
  );
}
