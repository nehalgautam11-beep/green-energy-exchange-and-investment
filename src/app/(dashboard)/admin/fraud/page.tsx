"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useEffect } from "react";

export default function FraudPage() {
  const [alerts, setAlerts] = useState<Array<{
    id: string;
    email?: string;
    reason?: string;
    status: string;
    severity?: string;
    category?: string;
    created_at?: string;
  }>>([]);
  const [status, setStatus] = useState("");

  async function loadAlerts() {
    try {
      const r = await fetch("/api/admin/fraud/list", { cache: "no-store" });
      const d = await r.json();
      setAlerts(Array.isArray(d.alerts) ? d.alerts : []);
    } catch {
      setAlerts([]);
    }
  }

  useEffect(() => {
    void loadAlerts();
    const id = setInterval(loadAlerts, 5000);
    return () => clearInterval(id);
  }, []);

  async function update(id: string, nextStatus: string) {
    setStatus("");
    try {
      const res = await fetch("/api/admin/fraud/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status: nextStatus,
          created_at: alerts.find((x) => x.id === id)?.created_at,
          email: alerts.find((x) => x.id === id)?.email,
          reason: alerts.find((x) => x.id === id)?.reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Update failed");
        return;
      }
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
      setStatus(`Alert ${id} updated to ${nextStatus}`);
      await loadAlerts();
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
                <p className="font-medium text-slate-900">{a.email || "Unknown user"}</p>
                <p className="text-sm text-slate-600">{a.reason || "No reason"}</p>
                <p className="text-xs text-slate-500">{a.category} • {a.severity}</p>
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
