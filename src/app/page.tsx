"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

const pillars = [
  { title: "AI-Powered Matching", text: "Demand forecasting, dynamic price bands, and auto-route suggestions." },
  { title: "Secure Settlement", text: "Blockchain transaction refs + auditable trade lifecycle." },
  { title: "Gov-Grade Control", text: "Compliance workflows, subsidy approvals, and CSV audit exports." },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-6 pb-16 pt-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-yellow-300/30 blur-3xl" />
        <div className="absolute right-0 top-10 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <nav className="relative mx-auto flex w-full max-w-6xl items-center justify-between rounded-2xl border border-yellow-200 bg-white/90 px-5 py-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Green Energy Exchange logo"
            width={46}
            height={46}
            className="rounded-md border border-amber-200 bg-white object-contain p-1"
            priority
          />
          <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Green Energy Exchange</p>
          <p className="text-lg font-bold text-slate-900">Industrial Energy Trading Cloud</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Log in</Link>
          <Link href="/signup" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Create Account</Link>
        </div>
      </nav>

      <main className="relative mx-auto mt-12 grid w-full max-w-6xl gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6 rounded-3xl border border-yellow-200 bg-white p-8 shadow-sm">
          <span className="brand-chip inline-flex rounded-full px-3 py-1 text-xs font-semibold">Enterprise SaaS • Renewable Grid</span>
          <h1 className="text-5xl font-bold leading-tight text-slate-900">
            Build resilient local energy markets with a platform that looks and works like production software.
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            Buyers, producers, investors, and regulators collaborate in one operating system with realtime data sync, payment workflows, and audit-ready controls.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup" className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700">Launch Workspace</Link>
            <Link href="/consumer" className="rounded-xl border border-amber-300 bg-amber-50 px-6 py-3 font-semibold text-amber-900 hover:bg-amber-100">Open Demo Console</Link>
          </div>
          <div className="grid gap-3 pt-3 sm:grid-cols-3">
            {[
              ["Trades Processed", "124,000+"],
              ["Carbon Saved", "8.2M tons"],
              ["Regulatory Compliance", "98.7%"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          {pillars.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="rounded-2xl border border-yellow-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.text}</p>
            </motion.div>
          ))}

          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Why Teams Pick This</p>
            <ul className="mt-2 space-y-1 text-sm text-emerald-900">
              <li>Realtime dashboards without page reload</li>
              <li>Role-specific views that actually feel different</li>
              <li>Admin tools with import/export and approval controls</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
