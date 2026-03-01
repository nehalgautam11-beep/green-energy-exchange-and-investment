"use client";

import { useState } from "react";
import { motion } from "framer-motion";

const initialAlerts = [
  { id: "F1", user: "Farmer #231", issue: "Meter tampering", status: "SUSPENDED" },
  { id: "F2", user: "Producer #89", issue: "Anomaly detected", status: "Under review" },
];

export default function FraudPage() {
  const [alerts, setAlerts] = useState(initialAlerts);
  const [status, setStatus] = useState("");

  async function update(id: string, nextStatus: string) {
    setStatus("");
    try {
      const res = await fetch("/api/admin/fraud/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Update failed");
        return;
      }
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
      setStatus(`Alert ${id} updated to ${nextStatus}`);
    } catch {
      setStatus("Update failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Fraud Alerts</h1>
      <p className="text-sm text-slate-600">Rule-based flagging • Manual suspend/clear</p>
      <div className="space-y-4">
        {alerts.map((a) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">{a.user}</p>
                <p className="text-sm text-slate-600">{a.issue}</p>
              </div>
              <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-800">{a.status}</span>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => update(a.id, "SUSPENDED")} className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50">Suspend</button>
              <button onClick={() => update(a.id, "CLEARED")} className="rounded-md border border-emerald-300 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50">Clear</button>
            </div>
          </motion.div>
        ))}
      </div>
      {status && <p className="text-sm text-emerald-700">{status}</p>}
    </div>
  );
}
