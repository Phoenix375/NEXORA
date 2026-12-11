"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function SignInForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
        credentials: "same-origin",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        setError(result.error ?? "We couldn't sign you in. Please try again.");
        return;
      }
      window.location.assign("/");
    } catch {
      setError("We couldn't reach NEXORA. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-aside" aria-label="NEXORA introduction">
        <Link className="auth-brand" href="/"><span className="brand-mark">N</span>NEXORA</Link>
        <div className="auth-aside-copy">
          <span className="auth-eyebrow">YOUR ACADEMIC WORKSPACE</span>
          <h1>Make room for<br/><em>meaningful learning.</em></h1>
          <p>A calmer place to organise your courses, resources and next steps.</p>
        </div>
        <span className="auth-aside-foot">Learn with clarity. Move with purpose.</span>
      </section>

      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark">N</span>NEXORA</div>
          <span className="auth-eyebrow">WELCOME BACK</span>
          <h2>Sign in to NEXORA</h2>
          <p className="auth-intro">Enter your username and password to continue.</p>

          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={32}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Your username"
              required
            />

            <div className="auth-password-label">
              <label htmlFor="password">Password</label>
              <Link href="/forgot-password">Forgot password?</Link>
            </div>
            <div className="auth-password-field">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
              <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={loading || !username.trim() || !password}>
              {loading ? "Signing in…" : "Sign in"}
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="auth-privacy">Your email address stays private and is never used as your public sign-in name.</p>
        </div>
        <footer className="auth-footer">© {new Date().getFullYear()} NEXORA. Built for your learning journey.</footer>
      </section>
    </main>
  );
}
