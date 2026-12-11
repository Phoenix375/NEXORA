"use client";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="dashboard-error-page">
      <section className="dashboard-error-card" role="alert">
        <span className="dashboard-error-mark">N</span>
        <p className="auth-eyebrow">NEXORA DASHBOARD</p>
        <h1>We couldn&apos;t load your workspace.</h1>
        <p>Your account is safe. Try loading the Dashboard again.</p>
        <button type="button" onClick={() => reset()}>Try again</button>
      </section>
    </main>
  );
}
