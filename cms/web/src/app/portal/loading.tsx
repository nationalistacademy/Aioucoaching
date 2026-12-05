export default function PortalLoading() {
  return (
    <div className="cms-loading" aria-label="Loading workspace" role="status">
      <div className="cms-skeleton" style={{ height: 210 }} />
      <div
        className="cms-skeleton"
        style={{ height: 148, width: "100%", maxWidth: 420 }}
      />
      <div className="cms-skeleton" style={{ height: 320 }} />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
