"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignInPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("verification") === "invalid") setInfo("That verification or recovery link is invalid or expired. Request a new link.");
    if (params.get("password") === "updated") setInfo("Your password was updated. Sign in with your new password.");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        setError("We couldn't sign you in with those details. Check your username and password, then try again.");
        return;
      }

      const requested = new URLSearchParams(window.location.search).get("next") ?? "/";
      const destination = new URL(requested, window.location.origin);
      const safeDestination = destination.origin === window.location.origin
        ? destination.pathname + destination.search + destination.hash
        : "/";
      router.replace(safeDestination);
      router.refresh();
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="sign-in-title">
        <Link href="/" className="auth-brand" aria-label="NEXORA home">
          <span className="brand-mark">N</span><span>NEXORA</span>
        </Link>
        <div className="auth-heading">
          <span className="auth-eyebrow">YOUR LEARNING SPACE</span>
          <h1 id="sign-in-title">Welcome back</h1>
          <p>Sign in to continue your learning journey.</p>
        </div>

        {info && <p className="auth-success" role="status">{info}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none"
            spellCheck={false} maxLength={32} required value={username}
            onChange={(event) => setUsername(event.target.value)} placeholder="Enter your username" />
          <div className="auth-password-label">
            <label htmlFor="password">Password</label>
            <Link href="/forgot-password">Forgot password?</Link>
          </div>
          <div className="auth-password-wrap">
            <input id="password" name="password" type={showPassword ? "text" : "password"}
              autoComplete="current-password" required maxLength={256} value={password}
              onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
            <button type="button" onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading || !username.trim() || !password}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">New to NEXORA? <Link href="/sign-up">Create an account</Link></p>
        <p className="auth-footnote">Your recovery email stays private and is only used for account verification and recovery.</p>
      </section>
    </main>
  );
}
