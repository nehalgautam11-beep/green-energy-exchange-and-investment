"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type Order = {
  id: string;
  kwh: number;
  price: number;
  created_at: string;
  tx_hash?: string | null;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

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
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Blockchain Tx</p>
                <p className="max-w-[180px] truncate text-sm text-emerald-700">{o.tx_hash || "off-chain"}</p>
              </div>
            </div>
          </motion.div>
        ))}
        {orders.length === 0 && <p className="text-sm text-slate-600">No orders yet.</p>}
      </div>
    </div>
  );
}
