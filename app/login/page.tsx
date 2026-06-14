"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="login-wrap" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!r.ok) { const d = await r.json().catch(() => ({})); setErr(d.error || "Login failed"); setBusy(false); return; }
      router.push(sp.get("from") || "/dashboard");
      router.refresh();
    } catch { setErr("Network error"); setBusy(false); }
  }

  return (
    <div className="login-wrap">
      <form className="login-card card" onSubmit={submit}>
        <div className="login-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-dark" src="/logo.png" alt="CarPrices.ae" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-light" src="/logo-white.png" alt="CarPrices.ae" />
        </div>
        <h1>Admin sign in</h1>
        <p className="muted">Manage listings, leads and content.</p>

        <div className="lf"><label>Email</label>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@carprices.ae" required />
        </div>
        <div className="lf"><label>Password</label>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
        </div>

        {err && <div className="login-err">{err}</div>}

        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 4 }}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
