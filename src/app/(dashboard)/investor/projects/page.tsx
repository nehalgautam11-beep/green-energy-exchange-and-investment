"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const projects = [
  { id: "1", name: "Biogas Plant #456", type: "biogas", roi: 18.2, risk: 92 },
  { id: "2", name: "Solar Farm #12", type: "solar", roi: 14.5, risk: 88 },
  { id: "3", name: "Wind Farm #7", type: "wind", roi: 16.1, risk: 85 },
];

type Investment = {
  id: string;
  project_id: string;
  amount: number;
  payment_method: string;
  gateway_ref: string;
};

export default function ProjectsPage() {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [investments, setInvestments] = useState<Investment[]>([]);

  const loadInvestments = async () => {
    try {
      const res = await fetch("/api/invest/my", { cache: "no-store" });
      const data = await res.json();
      setInvestments(data.investments ?? []);
    } catch {
      setInvestments([]);
    }
  };

  useEffect(() => {
    void loadInvestments();
    const id = setInterval(loadInvestments, 10000);
    return () => clearInterval(id);
  }, []);

  async function invest(projectId: string, amount: number, paymentMethod: "card" | "upi" | "netbanking") {
    setLoadingId(projectId);
    setStatus("");

    try {
      const res = await fetch("/api/invest/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          amount,
          payment_method: paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Investment failed");
        return;
      }

      setStatus(`${data.message} Ref: ${data.gateway_ref}`);
      await loadInvestments();
    } catch {
      setStatus("Payment gateway is unreachable. Try again.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Projects & Checkout</h1>
      <p className="text-sm text-slate-600">GreenPay secure checkout enabled for all investments.</p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm"
          >
            <p className="font-semibold text-slate-900">{p.name}</p>
            <p className="text-sm capitalize text-slate-600">{p.type}</p>
            <div className="mt-4 flex justify-between">
              <span className="text-lg font-bold text-emerald-700">ROI {p.roi}%</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Risk {p.risk}</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <button
                onClick={() => invest(p.id, 10000, "card")}
                disabled={loadingId === p.id}
                className="rounded-md border border-slate-300 px-2 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Card ₹10k
              </button>
              <button
                onClick={() => invest(p.id, 25000, "upi")}
                disabled={loadingId === p.id}
                className="rounded-md border border-slate-300 px-2 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                UPI ₹25k
              </button>
              <button
                onClick={() => invest(p.id, 50000, "netbanking")}
                disabled={loadingId === p.id}
                className="rounded-md bg-emerald-600 px-2 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Invest ₹50k
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">My Live Investments</h2>
        <div className="mt-3 space-y-2 text-sm">
          {investments.slice(0, 5).map((inv) => (
            <div key={inv.id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
              <span>Project #{inv.project_id} • ₹{inv.amount.toLocaleString()} via {inv.payment_method}</span>
              <span className="text-emerald-700">{inv.gateway_ref}</span>
            </div>
          ))}
          {investments.length === 0 && <p className="text-slate-600">No investments yet.</p>}
        </div>
      </div>

      {status && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{status}</p>}
    </div>
  );
}
