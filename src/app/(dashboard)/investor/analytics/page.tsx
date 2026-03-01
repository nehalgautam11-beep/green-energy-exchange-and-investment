"use client";

import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, AreaChart, Area } from "recharts";

const roiData = [
  { month: "Jan", roi: 12, payout: 1.2 },
  { month: "Feb", roi: 14, payout: 1.6 },
  { month: "Mar", roi: 15, payout: 1.9 },
  { month: "Apr", roi: 16, payout: 2.1 },
  { month: "May", roi: 17, payout: 2.4 },
  { month: "Jun", roi: 18.2, payout: 2.7 },
];

export default function InvestorAnalyticsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">ROI Analytics</h1>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Portfolio ROI", "18.2%"],
          ["Projected Annual", "₹1.84L"],
          ["Risk-Adjusted Return", "13.6%"],
          ["Yield Consistency", "96%"],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-900">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">ROI Trend</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={roiData}>
                <XAxis dataKey="month" />
                <YAxis />
                <Line type="monotone" dataKey="roi" stroke="#0f8d45" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Dividend Projection (Lakh ₹)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={roiData}>
                <XAxis dataKey="month" />
                <YAxis />
                <Area type="monotone" dataKey="payout" stroke="#ffc425" fill="#ffe89f" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
