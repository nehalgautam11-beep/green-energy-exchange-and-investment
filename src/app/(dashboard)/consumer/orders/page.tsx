"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type Order = {
  id: string;
  kwh: number;
  price: number;
  created_at: string;
  tx_hash?: string | null;
  status?: "pending" | "completed" | "cancelled";
  settlement_ref?: string | null;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await fetch("/api/trade/my", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setOrders(data.orders ?? []);
        setUpdatedAt(new Date());
      } catch {
        if (!active) return;
        setOrders([]);
      }
    };

    void load();
    const id = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  async function cancelOrder(tradeId: string) {
    setActionId(tradeId);
    try {
      const res = await fetch("/api/trade/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trade_id: tradeId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to cancel");
        return;
      }
      setOrders((prev) => prev.map((x) => (x.id === tradeId ? { ...x, status: "cancelled" } : x)));
    } finally {
      setActionId(null);
    }
  }

  async function deleteOrder(tradeId: string) {
    setActionId(tradeId);
    try {
      const res = await fetch("/api/trade/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trade_id: tradeId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete");
        return;
      }
      setOrders((prev) => prev.filter((x) => x.id !== tradeId));
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Orders & Tracking</h1>
      <p className="text-sm text-slate-600">
        Live order history with settlement hash.
        {updatedAt ? ` Last sync: ${updatedAt.toLocaleTimeString()}` : ""}
      </p>
      <div className="space-y-4">
        {orders.map((o) => (
          <motion.div
            key={o.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-900">Order {o.id}</p>
                <p className="text-sm text-slate-600">{o.kwh} kWh • ₹{o.price.toFixed(2)}</p>
                <p className="text-xs text-slate-500">{new Date(o.created_at).toLocaleString()}</p>
                <p className={`text-xs font-semibold ${o.status === "completed" ? "text-emerald-700" : "text-amber-700"}`}>
                  {o.status?.toUpperCase() ?? "PENDING"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Blockchain Tx</p>
                <p className="max-w-[180px] truncate text-sm text-emerald-700">{o.tx_hash || "off-chain"}</p>
                {o.settlement_ref && <p className="text-xs text-slate-500">Settlement: {o.settlement_ref}</p>}
                <div className="mt-2 flex gap-2">
                  <button
                    disabled={actionId === o.id || o.status !== "pending"}
                    onClick={() => cancelOrder(o.id)}
                    className="rounded-md border border-amber-300 px-2 py-1 text-xs text-amber-800 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={actionId === o.id || o.status === "pending"}
                    onClick={() => deleteOrder(o.id)}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        {orders.length === 0 && <p className="text-sm text-slate-600">No orders yet.</p>}
      </div>
    </div>
  );
}
