import AuditApp from "@/components/AuditApp";

export default function Home() {
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brandMark" />
          SpendWise AI Audit
        </div>
        <nav className="nav" aria-label="Primary">
          <a href="#audit">Audit</a>
          <a href="#results">Report</a>
          <a href="/api/health">Status</a>
        </nav>
      </header>
      <AuditApp />
      <footer className="footer">Built for startup founders and engineering managers who want a second opinion before renewal.</footer>
    </main>
  );
}
