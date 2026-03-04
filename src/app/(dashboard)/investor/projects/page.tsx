"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { investProjects } from "@/lib/invest-market";

type Investment = {
  id: string;
  project_id: string;
  amount: number;
  payment_method: string;
  gateway_ref: string;
  side?: "buy" | "sell";
};

export default function ProjectsPage() {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [positions, setPositions] = useState<Array<{ project_id: string; project_name: string; units: number; current_value: number; pnl: number; live_roi: number | null }>>([]);
  const [market, setMarket] = useState<Record<string, { current_price: number; forecast: Array<{ step: number; price: number }> }>>({});
  const [customAmount, setCustomAmount] = useState<Record<string, number>>({});
  const [sellProject, setSellProject] = useState("");
  const [sellUnits, setSellUnits] = useState(1);

  const loadInvestments = async () => {
    try {
      const res = await fetch("/api/invest/my", { cache: "no-store" });
      const data = await res.json();
      setInvestments(data.investments ?? []);
      setPositions(data.positions ?? []);
    } catch {
      setInvestments([]);
      setPositions([]);
    }
  };

  useEffect(() => {
    void loadInvestments();
    const id = setInterval(loadInvestments, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const loadMarket = async () => {
      try {
        const res = await fetch("/api/invest/market", { cache: "no-store" });
        const data = await res.json();
        const map: Record<string, { current_price: number; forecast: Array<{ step: number; price: number }> }> = {};
        for (const p of data.projects ?? []) {
          map[p.id] = { current_price: Number(p.current_price ?? 0), forecast: Array.isArray(p.forecast) ? p.forecast : [] };
        }
        setMarket(map);
      } catch {
      }
    };
    void loadMarket();
    const id = setInterval(loadMarket, 8000);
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
        {investProjects.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm"
          >
            <p className="font-semibold text-slate-900">{p.name}</p>
            <p className="text-sm capitalize text-slate-600">{p.type}</p>
            <div className="mt-4 flex justify-between">
              <span className="text-lg font-bold text-emerald-700">Base ROI {p.baseRoi}%</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">₹{Number(market[p.id]?.current_price ?? p.unitPrice).toFixed(2)}/unit</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Forecast (ARIMA): {market[p.id]?.forecast?.slice(0, 3).map((f) => `T+${f.step} ₹${f.price}`).join(" • ") || "loading..."}
            </p>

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
            <div className="mt-3 flex gap-2">
              <input
                type="number"
                min={1}
                value={customAmount[p.id] ?? 0}
                onChange={(e) => setCustomAmount((s) => ({ ...s, [p.id]: Number(e.target.value) }))}
                placeholder="Custom amount"
                className="min-h-[40px] flex-1 rounded-md border border-slate-300 px-2 text-xs"
              />
              <button
                onClick={() => invest(p.id, Number(customAmount[p.id] ?? 0), "upi")}
                disabled={loadingId === p.id || Number(customAmount[p.id] ?? 0) <= 0}
                className="rounded-md border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50"
              >
                Invest Custom
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">My Positions</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_140px_auto]">
          <select
            value={sellProject}
            onChange={(e) => setSellProject(e.target.value)}
            className="min-h-[40px] rounded-md border border-slate-300 px-2 text-sm"
          >
            <option value="">Select project to sell</option>
            {positions.map((p) => (
              <option key={p.project_id} value={p.project_id}>{p.project_name} ({p.units.toFixed(4)} units)</option>
            ))}
          </select>
          <input
            type="number"
            min={0.000001}
            step={0.000001}
            value={sellUnits}
            onChange={(e) => setSellUnits(Number(e.target.value))}
            className="min-h-[40px] rounded-md border border-slate-300 px-2 text-sm"
          />
          <button
            onClick={async () => {
              if (!sellProject) {
                setStatus("Select a project first.");
                return;
              }
              setLoadingId(sellProject);
              try {
                const res = await fetch("/api/invest/sell", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ project_id: sellProject, units: sellUnits }),
                });
                const data = await res.json();
                if (!res.ok) {
                  setStatus(data.error ?? "Sell failed");
                } else {
                  setStatus(`Sold ${sellUnits} unit(s). Wallet credited ₹${Number(data.proceeds ?? 0).toFixed(2)}`);
                  await loadInvestments();
                }
              } finally {
                setLoadingId(null);
              }
            }}
            disabled={!sellProject || sellUnits <= 0 || loadingId === sellProject}
            className="rounded-md border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"
          >
            Sell Units
          </button>
        </div>
        <div className="mt-3 space-y-2 text-sm">
          {positions.slice(0, 6).map((pos) => (
            <div key={pos.project_id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
              <span>{pos.project_name} • {pos.units.toFixed(4)} units • ROI {Number(pos.live_roi ?? 0).toFixed(2)}%</span>
              <div className="flex items-center gap-3">
                <span className={pos.pnl >= 0 ? "text-emerald-700" : "text-red-700"}>P&L ₹{pos.pnl.toFixed(2)}</span>
                <button
                  onClick={async () => {
                    setLoadingId(pos.project_id);
                    try {
                      const res = await fetch("/api/invest/sell", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ project_id: pos.project_id, units: 1 }),
                      });
                      const data = await res.json();
                      if (!res.ok) {
                        setStatus(data.error ?? "Sell failed");
                      } else {
                        setStatus(`Sold 1 unit from ${pos.project_name}. Wallet credited ₹${Number(data.proceeds ?? 0).toFixed(2)}`);
                        await loadInvestments();
                      }
                    } finally {
                      setLoadingId(null);
                    }
                  }}
                  disabled={loadingId === pos.project_id || Number(pos.units) < 1}
                  className="rounded-md border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-800 disabled:opacity-50"
                >
                  Sell 1 Unit
                </button>
              </div>
            </div>
          ))}
          {positions.length === 0 && <p className="text-slate-600">No positions yet.</p>}
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">My Live Investments</h2>
        <div className="mt-3 space-y-2 text-sm">
          {investments.slice(0, 5).map((inv) => (
            <div key={inv.id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
              <span>{inv.side === "sell" ? "SELL" : "BUY"} • Project #{inv.project_id} • ₹{inv.amount.toLocaleString()} via {inv.payment_method}</span>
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
