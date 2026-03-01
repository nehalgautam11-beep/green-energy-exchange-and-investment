"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type Subscription = {
  id: string;
  kwh_per_day: number;
  price: number;
  status: string;
};

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  async function load() {
    const res = await fetch("/api/subscriptions", { cache: "no-store" });
    const data = await res.json();
    setPlans(data.subscriptions ?? []);
    setUpdatedAt(new Date());
  }

  useEffect(() => {
    void load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  async function addSubscription() {
    setLoading(true);
    setStatus("");
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kwh_per_day: 1000, price: 4.8 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Failed to add subscription");
        return;
      }
      setStatus("Subscription activated.");
      await load();
    } catch {
      setStatus("Subscription request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Subscriptions</h1>
      <p className="text-sm text-slate-600">
        Lock daily supply at fixed price. 1MW daily @ ₹4.8
        {updatedAt ? ` • Last sync ${updatedAt.toLocaleTimeString()}` : ""}
      </p>
      <div className="rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Active Plans</h2>
        <div className="mt-4 space-y-4">
          {plans.map((plan) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
            >
              <div>
                <p className="font-medium text-slate-900">{plan.kwh_per_day} kWh daily</p>
                <p className="text-sm text-slate-600">₹{plan.price}/unit locked</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-800">{plan.status}</span>
            </motion.div>
          ))}
          {plans.length === 0 && <p className="text-sm text-slate-600">No plans yet.</p>}
        </div>
        <button
          onClick={addSubscription}
          disabled={loading}
          className="mt-4 min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Subscription"}
        </button>
        {status && <p className="mt-2 text-sm text-emerald-700">{status}</p>}
      </div>
    </div>
  );
}
