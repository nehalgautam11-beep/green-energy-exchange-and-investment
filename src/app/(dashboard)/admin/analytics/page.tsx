"use client";

import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line } from "recharts";
import { mockStats } from "@/lib/mock-data";

const data = [
  { name: "Trades", value: mockStats.total_trades / 1000 },
  { name: "CO₂ (M tons)", value: mockStats.co2_saved / 1e6 },
  { name: "Subsidies (Cr)", value: mockStats.subsidies_unlocked / 1e7 },
];

const activity = [
  { slot: "09:00", tx: 580 },
  { slot: "12:00", tx: 920 },
  { slot: "15:00", tx: 1250 },
  { slot: "18:00", tx: 880 },
  { slot: "21:00", tx: 640 },
];

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Platform Analytics</h1>
      <p className="text-sm text-slate-600">124K trades • 8.2M tons CO₂ • Multirole system telemetry</p>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Realtime Transactions", "1,248/hr"],
          ["Fraud Flag Rate", "0.7%"],
          ["Subsidy Throughput", "₹3.4Cr/day"],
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
              <BarChart data={data}>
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
