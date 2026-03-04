"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/stores/useAppStore";

export default function AdminAccessPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/admin");
  const router = useRouter();
  const setRole = useAppStore((s) => s.setRole);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromQuery = new URLSearchParams(window.location.search).get("next");
    setNextPath(fromQuery || "/admin");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid password");
        return;
      }

      setRole("admin");
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Failed to verify password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 rounded-3xl border border-yellow-200 bg-white p-6 shadow-sm lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl bg-gradient-to-br from-yellow-100 via-amber-50 to-emerald-100 p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Government Console</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Secure Admin Verification</h1>
        <p className="mt-2 text-sm text-slate-600">Only authorized regulators can access compliance, fraud and subsidy controls.</p>
        <div className="mt-6 rounded-xl border border-amber-200 bg-white/80 p-4 text-sm text-slate-700">
          <p>• Session-based admin unlock</p>
          <p>• Audit-ready action traces</p>
          <p>• Re-login required after session expiry</p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-900">Enter Access Password</h2>
        <p className="mt-1 text-sm text-slate-600">Continue to the government admin panel.</p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] w-full rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Unlock Admin Panel"}
          </button>
        </form>
      </section>
    </div>
  );
}
