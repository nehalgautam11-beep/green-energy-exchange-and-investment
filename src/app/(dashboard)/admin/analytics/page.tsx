"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line } from "recharts";
const data = [
  { name: "Trades", value: 0 },
  { name: "CO₂ (M tons)", value: 0 },
  { name: "Subsidies (Cr)", value: 0 },
];

const activity = [
  { slot: "09:00", tx: 580 },
  { slot: "12:00", tx: 920 },
  { slot: "15:00", tx: 1250 },
  { slot: "18:00", tx: 880 },
  { slot: "21:00", tx: 640 },
];

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState({ total_trades: 0, co2_saved: 0, subsidies_unlocked: 0 });
  const [fraudCount, setFraudCount] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/governance/stats", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/fraud/list", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([s, f]) => {
      setStats(s);
      setFraudCount(Array.isArray(f.alerts) ? f.alerts.length : 0);
    }).catch(() => {});
  }, []);

  const chartData = [
    { name: "Trades", value: Number(stats.total_trades) / 1000 },
    { name: "CO₂ (M tons)", value: Number(stats.co2_saved) / 1e6 },
    { name: "Subsidies (Cr)", value: Number(stats.subsidies_unlocked) / 1e7 },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Platform Analytics</h1>
      <p className="text-sm text-slate-600">{Number(stats.total_trades).toLocaleString()} trades • {(Number(stats.co2_saved) / 1e6).toFixed(1)}M tons CO₂ • live telemetry</p>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Realtime Transactions", "1,248/hr"],
          ["Fraud Alerts", String(fraudCount)],
          ["Subsidy Throughput", `₹${(Number(stats.subsidies_unlocked) / 1e7).toFixed(1)}Cr`],
          ["System Uptime", "99.95%"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Key Metrics</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Bar dataKey="value" fill="#0f8d45" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Intraday Activity</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activity}>
                <XAxis dataKey="slot" />
                <YAxis />
                <Line type="monotone" dataKey="tx" stroke="#ffc425" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
