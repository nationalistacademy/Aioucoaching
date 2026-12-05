"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/portal");
    router.refresh();
  }

  return (
    <main className="cms-auth">
      <section className="cms-auth-brand">
        <div>
          <div className="cms-brand">
            <span className="cms-brand-mark" aria-hidden="true">
              A
            </span>
            <span>
              <strong>AIOU CMS</strong>
              <small>College workspace</small>
            </span>
          </div>

          <h1>
            One calm place for your <span>college day.</span>
          </h1>
          <p>
            People, classes, fees and expenses in a single workspace built for principals,
            teachers, accountants and office staff.
          </p>

          <div className="cms-auth-points" aria-hidden="true">
            <div>
              <i>✓</i> Role-aware portal
            </div>
            <div>
              <i>✓</i> Responsive on every screen
            </div>
            <div>
              <i>✓</i> Records protected by row-level security
            </div>
          </div>
        </div>

        <div className="cms-auth-meta">
          <span>Independent college product</span>
          <span>Separate from AIOU LMS</span>
        </div>
      </section>

      <section className="cms-auth-panel">
        <div className="cms-auth-card">
          <p className="cms-eyebrow">Secure access</p>
          <h2>Welcome back</h2>
          <p className="cms-auth-sub">Sign in with your college account to continue.</p>

          <form onSubmit={onSubmit}>
            <div className="cms-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                placeholder="you@college.edu.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="cms-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error ? (
              <p className="cms-auth-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="cms-auth-submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
              {!loading ? <span aria-hidden="true">→</span> : null}
            </button>
          </form>

          <p className="cms-auth-foot">
            Access is limited to authorised college staff and students. Contact the office if
            you cannot sign in.
          </p>
        </div>
      </section>
    </main>
  );
}
