"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [upiId, setUpiId] = useState("");
  const [location, setLocation] = useState("");
  const [workspaceField, setWorkspaceField] = useState("other");
  const [role, setRole] = useState("consumer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          mobile,
          whatsapp,
          upi_id: upiId,
          location,
          workspace_field: workspaceField,
          role,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Signup failed");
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
        <div className="absolute -left-20 top-0 h-96 w-96 rounded-full bg-yellow-300/35 blur-3xl" />
        <div className="absolute -right-10 bottom-0 h-96 w-96 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-yellow-200 bg-white shadow-2xl lg:grid-cols-[0.95fr_1.05fr]">
        <section className="brand-gradient p-8 text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">Fast Onboarding</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight">Create your energy trading workspace in minutes.</h1>
          <p className="mt-3 text-sm text-emerald-100">Producer, consumer, investor, and admin modules are all included from day one.</p>
          <div className="mt-8 grid gap-2 text-sm">
            <p>• Live marketplace + geo discovery</p>
            <p>• Built-in payment and investment paths</p>
            <p>• AI assistant with guardrails</p>
          </div>
        </section>

        <section className="p-8">
          <h2 className="text-2xl font-bold text-slate-900">Create account</h2>
          <p className="mt-1 text-sm text-slate-600">Start with secure email authentication.</p>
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
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
              minLength={6}
            />
            <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3">
              <option value="consumer">Consumer</option>
              <option value="producer">Producer</option>
              <option value="investor">Investor</option>
            </select>
            <input
              type="tel"
              placeholder="Mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            <input
              type="tel"
              placeholder="WhatsApp number"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            <input
              type="text"
              placeholder="UPI ID (example@upi)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            <input
              type="text"
              placeholder="Location (City, State)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
              required
            />
            <select
              value={workspaceField}
              onChange={(e) => setWorkspaceField(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            >
              <option value="hospital">Hospital</option>
              <option value="school">School</option>
              <option value="factory">Factory</option>
              <option value="retail">Retail</option>
              <option value="residential">Residential</option>
              <option value="other">Other</option>
            </select>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-xl bg-emerald-600 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Workspace"}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            Already have access?{" "}
            <Link href="/login" className="font-semibold text-emerald-700 hover:underline">Log in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
