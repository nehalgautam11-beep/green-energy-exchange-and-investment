"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { buildWhatsappLink } from "@/lib/whatsapp";

const generationData = [
  { hour: "06:00", kwh: 8 },
  { hour: "09:00", kwh: 26 },
  { hour: "12:00", kwh: 44 },
  { hour: "15:00", kwh: 31 },
  { hour: "18:00", kwh: 12 },
];

export default function ProducerDashboard() {
  const [queue, setQueue] = useState<Array<{
    id: string;
    kwh: number;
    price: number;
    status: "pending" | "completed" | "cancelled";
    created_at: string;
    buyer?: {
      email?: string | null;
      whatsapp?: string | null;
      location?: string | null;
      workspace_field?: string | null;
    };
  }>>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/trade/producer-queue", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setQueue(Array.isArray(data.orders) ? data.orders : []);
      } catch {
        if (!active) return;
      }
    };
    void load();
    const id = setInterval(load, 6000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  async function completeOrder(tradeId: string) {
    setLoadingId(tradeId);
    try {
      const res = await fetch("/api/trade/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trade_id: tradeId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to complete order");
        return;
      }
      setQueue((prev) => prev.map((x) => (x.id === tradeId ? { ...x, status: "completed" } : x)));
    } catch {
      alert("Failed to complete order.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Producer Control Center</h1>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Active Listings", value: "12", hint: "+2 today" },
          { label: "Energy Generated", value: "1,284 kWh", hint: "Last 24h" },
          { label: "Avg Sell Price", value: "₹5.41", hint: "Per kWh" },
          { label: "Fulfillment", value: "98.2%", hint: "On-time dispatch" },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
            <p className="text-xs text-emerald-700">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { label: "New Energy Listing", href: "/producer/list", icon: "➕", desc: "Create listing with geo and camera proof" },
          { label: "Buyers Map", href: "/producer/map", icon: "🗺️", desc: "See nearby demand heat in 5km radius" },
          { label: "Wallet & Carbon", href: "/wallet", icon: "💰", desc: "Track payouts and carbon credits" },
        ].map((c) => (
          <Link key={c.href} href={c.href}>
            <motion.div whileHover={{ scale: 1.01 }} className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
              <span className="text-2xl">{c.icon}</span>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">{c.label}</h3>
              <p className="mt-1 text-sm text-slate-600">{c.desc}</p>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="font-semibold text-slate-900">Daily Generation Curve</h2>
          <p className="mt-1 text-sm text-slate-500">AI demand model synced with weather variance.</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={generationData}>
                <XAxis dataKey="hour" />
                <YAxis />
                <Area type="monotone" dataKey="kwh" stroke="#16803d" fill="#bbf7d0" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Dispatch Queue</h2>
          <div className="mt-3 space-y-3 text-sm">
            {queue.slice(0, 5).map((q) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-3">
                <p className="font-medium text-slate-800">{q.buyer?.email ?? "Consumer"}</p>
                <p className="text-slate-500">{q.kwh} kWh • ₹{q.price.toFixed(2)} • {q.buyer?.workspace_field ?? "standard"}</p>
                <p className="text-xs text-slate-500">{q.buyer?.location ?? "Unknown location"}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${q.status === "completed" ? "text-emerald-700" : "text-amber-700"}`}>
                    {q.status.toUpperCase()}
                  </span>
                  <button
                    disabled={q.status !== "pending" || loadingId === q.id}
                    onClick={() => completeOrder(q.id)}
                    className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {loadingId === q.id ? "Completing..." : "Complete"}
                  </button>
                </div>
                {q.buyer?.whatsapp && (
                  (() => {
                    const link = buildWhatsappLink(q.buyer?.whatsapp, `Your ${q.kwh} kWh order is being processed.`);
                    if (!link) return <span className="mt-2 inline-block text-xs text-slate-400">Invalid WhatsApp</span>;
                    return (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
                      >
                        Notify on WhatsApp
                      </a>
                    );
                  })()
                )}
              </div>
            ))}
            {queue.length === 0 && (
              <p className="rounded-lg border border-dashed border-slate-300 p-3 text-slate-500">No real pending orders yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
