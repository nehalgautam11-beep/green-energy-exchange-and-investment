"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, AreaChart, Area } from "recharts";

const roiData = [
  { month: "Jan", roi: 12 },
  { month: "Feb", roi: 14 },
  { month: "Mar", roi: 15 },
  { month: "Apr", roi: 16 },
  { month: "May", roi: 17 },
  { month: "Jun", roi: 18.2 },
];

const riskData = [
  { name: "Solar", risk: 32 },
  { name: "Biogas", risk: 24 },
  { name: "Wind", risk: 40 },
];

export default function InvestorDashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Investor Intelligence Desk</h1>
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "ROI", value: "18.2%", sub: "Biogas #456" },
          { label: "Risk Score", value: "92", sub: "Green, insured" },
          { label: "Energy NFTs", value: "3", sub: "Tokenized certificates" },
          { label: "Dividends", value: "₹12.4K", sub: "Current month" },
        ].map((s) => (
          <motion.div key={s.label} whileHover={{ scale: 1.01 }} className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="font-medium text-slate-700">{s.label}</p>
            <p className="text-sm text-slate-500">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/investor/projects">
          <motion.div whileHover={{ scale: 1.01 }} className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">Projects</h2>
            <p className="mt-2 text-sm text-slate-600">Browse audited biogas, solar, and wind projects with underwriting details.</p>
          </motion.div>
        </Link>
        <Link href="/investor/nfts">
          <motion.div whileHover={{ scale: 1.01 }} className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">Energy NFTs</h2>
            <p className="mt-2 text-sm text-slate-600">Own and transfer production certificates on Polygon rails.</p>
          </motion.div>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">ROI Trend</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={roiData}>
                <XAxis dataKey="month" />
                <YAxis />
                <Line type="monotone" dataKey="roi" stroke="#16803d" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Sector Risk Profile</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={riskData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Area type="monotone" dataKey="risk" stroke="#f4b400" fill="#fde68a" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
