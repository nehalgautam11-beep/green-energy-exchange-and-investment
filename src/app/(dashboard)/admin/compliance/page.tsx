"use client";

import { motion } from "framer-motion";
import { mockStats } from "@/lib/mock-data";

export default function CompliancePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Compliance Command Center</h1>
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Compliance Rate", value: `${mockStats.compliance_rate}%`, icon: "✅" },
          { label: "Total Trades", value: mockStats.total_trades.toLocaleString(), icon: "📊" },
          { label: "CO₂ Saved", value: `${(mockStats.co2_saved / 1e6).toFixed(1)}M tons`, icon: "🌱" },
          { label: "Subsidies", value: `₹${(mockStats.subsidies_unlocked / 1e7).toFixed(0)}Cr`, icon: "💰" },
        ].map((s) => (
          <motion.div
            key={s.label}
            whileHover={{ scale: 1.02 }}
            className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
          >
            <span className="text-2xl">{s.icon}</span>
            <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="font-medium text-slate-700">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Current Audit Window</h2>
          <p className="mt-2 text-sm text-slate-600">7 anomaly checks passed in last 24h. 2 alerts pending manual review.</p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="rounded-lg border border-slate-200 p-3">Meter drift threshold: <strong>0.8%</strong></div>
            <div className="rounded-lg border border-slate-200 p-3">Ledger reconciliation lag: <strong>11 sec</strong></div>
            <div className="rounded-lg border border-slate-200 p-3">Policy mismatch count: <strong>0</strong></div>
          </div>
        </div>

        <div className="rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Regulatory Checklist</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>• KYC verification coverage above 99%</li>
            <li>• Subsidy allocation signed and archived</li>
            <li>• Trade settlement hash retention enabled</li>
            <li>• Geo-evidence capture active for producer listings</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
