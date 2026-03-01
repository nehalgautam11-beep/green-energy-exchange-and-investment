"use client";

import { useState } from "react";

export default function SubsidyPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  async function approve() {
    setLoading(true);
    setStatus("");
    try {
      const res = await fetch("/api/admin/subsidy/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 5000000, note: "MNRE one-click approval" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Approval failed");
        return;
      }
      setStatus(data.message || "Approved");
    } catch {
      setStatus("Approval request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Subsidy & MNRE</h1>
      <p className="text-sm text-slate-600">₹42Cr subsidies • One-click MNRE approval</p>
      <div className="rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">MNRE Checker</h2>
        <p className="mt-2 text-sm text-slate-600">Eligibility checklist • Status: Ready for approval</p>
        <button
          onClick={approve}
          disabled={loading}
          className="mt-4 min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? "Approving..." : "One-Click Approval"}
        </button>
        {status && <p className="mt-2 text-sm text-emerald-700">{status}</p>}
      </div>
    </div>
  );
}
