"use client";

import { useEffect, useState } from "react";

export default function SubsidyPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [requests, setRequests] = useState<Array<{
    id: string;
    email?: string | null;
    role?: string;
    mobile?: string | null;
    whatsapp?: string | null;
    upi_id?: string | null;
    location?: string | null;
    workspace_field?: string | null;
    subsidy_status?: string | null;
    subsidy_amount?: number | null;
    account_status?: string | null;
  }>>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function loadRequests() {
    try {
      const res = await fetch("/api/admin/subsidy/requests", { cache: "no-store" });
      const data = await res.json();
      setRequests(Array.isArray(data.requests) ? data.requests : []);
    } catch {
      setRequests([]);
    }
  }

  useEffect(() => {
    void loadRequests();
    const id = setInterval(loadRequests, 7000);
    return () => clearInterval(id);
  }, []);

  async function approve(userId: string) {
    setLoading(true);
    setStatus("");
    try {
      const res = await fetch("/api/admin/subsidy/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 5000000, note: "MNRE one-click approval", user_id: userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Approval failed");
        return;
      }
      setStatus(data.message || "Approved");
      await loadRequests();
    } catch {
      setStatus("Approval request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Subsidy & MNRE</h1>
      <p className="text-sm text-slate-600">Live producer subsidy queue with profile details</p>
      <div className="rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">MNRE Checker</h2>
        <p className="mt-2 text-sm text-slate-600">Approve producer requests and audit entered details.</p>
        {status && <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{status}</p>}
        <div className="mt-4 space-y-2">
          {requests.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{r.email || "No email"}</p>
                  <p className="text-xs text-slate-500">{r.workspace_field || "other"} • {r.location || "No location"} • {r.mobile || "No mobile"}</p>
                  <p className="text-xs text-slate-500">Status: {(r.subsidy_status || "none").toUpperCase()} • Amount: ₹{Number(r.subsidy_amount || 0).toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setSelectedId(r.id)} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs">View Details</button>
                  <button
                    onClick={() => approve(r.id)}
                    disabled={loading || r.subsidy_status === "approved"}
                    className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                  >
                    {loading ? "Approving..." : "Approve"}
                  </button>
                </div>
              </div>
              {selectedId === r.id && (
                <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-slate-700">
                  <p>User ID: {r.id}</p>
                  <p>Role: {r.role || "producer"}</p>
                  <p>Email: {r.email || "NA"}</p>
                  <p>Mobile: {r.mobile || "NA"}</p>
                  <p>WhatsApp: {r.whatsapp || "NA"}</p>
                  <p>UPI: {r.upi_id || "NA"}</p>
                  <p>Location: {r.location || "NA"}</p>
                  <p>Field: {r.workspace_field || "other"}</p>
                  <p>Account: {r.account_status || "active"}</p>
                </div>
              )}
            </div>
          ))}
          {requests.length === 0 && <p className="text-sm text-slate-500">No producer records found.</p>}
        </div>
      </div>
    </div>
  );
}
