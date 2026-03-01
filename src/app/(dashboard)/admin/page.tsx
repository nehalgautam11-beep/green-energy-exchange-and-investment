"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { mockStats } from "@/lib/mock-data";

const datasets = ["energy_listings", "trades", "profiles", "users"] as const;

type Dataset = (typeof datasets)[number];

export default function AdminDashboard() {
  const [dataset, setDataset] = useState<Dataset>("energy_listings");
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleExport() {
    setStatus("");
    const res = await fetch(`/api/admin/csv/export?dataset=${dataset}`);
    if (!res.ok) {
      const err = await res.json();
      setStatus(err.error || "Export failed");
      return;
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    setStatus("CSV exported successfully");
  }

  async function handleImport(file: File) {
    setImporting(true);
    setStatus("");
    try {
      const csv = await file.text();
      const res = await fetch("/api/admin/csv/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataset, csv }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Import failed");
        return;
      }
      setStatus(`Import complete: ${data.processed} rows processed`);
    } catch {
      setStatus("Import failed");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Admin Dashboard
      </h1>
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Compliance", value: `${mockStats.compliance_rate}%`, icon: "✅" },
          { label: "Total Trades", value: mockStats.total_trades.toLocaleString(), icon: "📊" },
          { label: "Subsidies Unlocked", value: `₹${(mockStats.subsidies_unlocked / 1e7).toFixed(0)}Cr`, icon: "💰" },
          { label: "CO₂ Saved", value: `${(mockStats.co2_saved / 1e6).toFixed(1)}M tons`, icon: "🌱" },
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

      <div className="space-y-4 rounded-xl border border-yellow-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">CSV Data Operations</h2>
        <p className="text-sm text-slate-600">
          Export live datasets for audit, or import corrected rows back into the platform.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={dataset}
            onChange={(e) => setDataset(e.target.value as Dataset)}
            className="min-h-[48px] rounded-lg border border-slate-300 px-4"
          >
            {datasets.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <button
            onClick={handleExport}
            className="min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700"
          >
            Export CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImport(file);
            }}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="min-h-[48px] rounded-lg border border-amber-300 px-4 hover:bg-amber-50 disabled:opacity-50"
          >
            {importing ? "Importing..." : "Import CSV"}
          </button>
        </div>
        {status && <p className="text-sm text-emerald-700">{status}</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <motion.a
          href="/admin/compliance"
          whileHover={{ scale: 1.01 }}
          className="flex min-h-[48px] items-center gap-4 rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
        >
          <span className="text-2xl">✅</span>
          <div>
            <h3 className="font-semibold">Compliance Panel</h3>
            <p className="text-sm text-slate-600">Live compliance metrics</p>
          </div>
        </motion.a>
        <motion.a
          href="/admin/fraud"
          whileHover={{ scale: 1.01 }}
          className="flex min-h-[48px] items-center gap-4 rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
        >
          <span className="text-2xl">🚨</span>
          <div>
            <h3 className="font-semibold">Fraud Alerts</h3>
            <p className="text-sm text-slate-600">Meter tampering flagged</p>
          </div>
        </motion.a>
        <motion.a
          href="/admin/subsidy"
          whileHover={{ scale: 1.01 }}
          className="flex min-h-[48px] items-center gap-4 rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
        >
          <span className="text-2xl">💰</span>
          <div>
            <h3 className="font-semibold">Subsidy & MNRE</h3>
            <p className="text-sm text-slate-600">One-click approval</p>
          </div>
        </motion.a>
        <motion.a
          href="/admin/analytics"
          whileHover={{ scale: 1.01 }}
          className="flex min-h-[48px] items-center gap-4 rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
        >
          <span className="text-2xl">📈</span>
          <div>
            <h3 className="font-semibold">Analytics</h3>
            <p className="text-sm text-slate-600">124K trades, 8.2M tons CO₂</p>
          </div>
        </motion.a>
      </div>
    </div>
  );
}
