"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line } from "recharts";

const weekly = [
  { name: "Mon", kwh: 120 },
  { name: "Tue", kwh: 98 },
  { name: "Wed", kwh: 145 },
  { name: "Thu", kwh: 87 },
  { name: "Fri", kwh: 210 },
  { name: "Sat", kwh: 165 },
  { name: "Sun", kwh: 132 },
];

const costTrend = [
  { slot: "6AM", cost: 5.9 },
  { slot: "10AM", cost: 5.4 },
  { slot: "2PM", cost: 5.1 },
  { slot: "6PM", cost: 5.8 },
  { slot: "10PM", cost: 5.3 },
];

export default function ConsumerDashboard() {
  const [stats, setStats] = useState({ total_trades: 0, subsidies_unlocked: 0, compliance_rate: 0 });
  useEffect(() => {
    fetch("/api/governance/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Consumer Operations</h1>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Current Demand", value: "524 kWh", hint: "Next 24h" },
          { label: "Best Offer", value: "₹4.82/kWh", hint: "Biogas cluster" },
          { label: "Open Orders", value: "6", hint: "2 in transit" },
          { label: "Carbon Saved", value: "96 kg", hint: "This week" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-emerald-700">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "Need Energy NOW", href: "/consumer/search", icon: "⚡" },
          { label: "Subscriptions", href: "/consumer/subscriptions", icon: "📦" },
          { label: "Orders & Tracking", href: "/consumer/orders", icon: "🧾" },
        ].map((c) => (
          <Link key={c.href} href={c.href}>
            <motion.div whileHover={{ scale: 1.01 }} className="flex min-h-[56px] items-center gap-4 rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
              <span className="text-2xl">{c.icon}</span>
              <span className="font-medium text-slate-800">{c.label}</span>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Weekly Consumption</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <XAxis dataKey="name" />
                <YAxis />
                <Bar dataKey="kwh" fill="#16803d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Live Price Trend</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={costTrend}>
                <XAxis dataKey="slot" />
                <YAxis domain={[4.5, 6.2]} />
                <Line type="monotone" dataKey="cost" stroke="#f4b400" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
        <h2 className="mb-2 font-semibold text-slate-900">Platform Throughput</h2>
        <p className="text-sm text-slate-600">
          {Number(stats.total_trades).toLocaleString()} trades processed • ₹{(Number(stats.subsidies_unlocked) / 1e7).toFixed(1)}Cr subsidy unlocked • {Number(stats.compliance_rate).toFixed(2)}% compliance.
        </p>
      </div>
    </div>
  );
}
