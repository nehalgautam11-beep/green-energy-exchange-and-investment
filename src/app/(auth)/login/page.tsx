"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }

      router.push("/consumer");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-0 h-80 w-80 rounded-full bg-yellow-300/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-yellow-200 bg-white shadow-2xl lg:grid-cols-[0.95fr_1.05fr]">
        <section className="brand-gradient p-8 text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">Operations Console</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight">Welcome back to your energy marketplace.</h1>
          <p className="mt-3 text-sm text-emerald-100">Manage trades, monitor settlement, approve subsidies, and run investor workflows in one workspace.</p>
          <div className="mt-8 space-y-2 text-sm">
            <p>• Realtime dashboards</p>
            <p>• On-chain transaction references</p>
            <p>• Government-grade admin controls</p>
          </div>
        </section>

        <section className="p-8">
          <h2 className="text-2xl font-bold text-slate-900">Log in</h2>
          <p className="mt-1 text-sm text-slate-600">Access your organization workspace.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              placeholder="Work email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-xl bg-emerald-600 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Enter Dashboard"}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            New here?{" "}
            <Link href="/signup" className="font-semibold text-emerald-700 hover:underline">Create account</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
