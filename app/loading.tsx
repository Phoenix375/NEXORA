export default function DashboardLoading() {
  return (
    <main className="dashboard-loading" aria-busy="true" aria-label="Loading NEXORA Dashboard">
      <div className="loading-sidebar">
        <span className="skeleton-block loading-brand" />
        <span className="skeleton-block loading-nav" />
        <span className="skeleton-block loading-nav" />
        <span className="skeleton-block loading-nav" />
        <span className="skeleton-block loading-nav" />
      </div>
      <section className="loading-workspace">
        <div className="loading-topbar"><span className="skeleton-block loading-search" /><span className="skeleton-block loading-avatar" /></div>
        <span className="skeleton-block loading-greeting" />
        <span className="skeleton-block loading-subtitle" />
        <div className="skeleton-block loading-hero" />
        <div className="loading-card-grid">
          <span className="skeleton-block loading-card" />
          <span className="skeleton-block loading-card" />
          <span className="skeleton-block loading-card" />
        </div>
      </section>
    </main>
  );
}
