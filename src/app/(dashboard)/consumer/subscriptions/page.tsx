"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type Subscription = {
  id: string;
  listing_id?: string;
  kwh_per_day: number;
  price: number;
  term_days?: number;
  total_amount?: number;
  status: string;
};

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<Subscription[]>([]);
  const [vendors, setVendors] = useState<Array<{ id: string; type: string; kwh: number; dynamic_price_per_kwh?: number; price: number }>>([]);
  const [selectedVendor, setSelectedVendor] = useState("");
  const [kwhPerDay, setKwhPerDay] = useState(100);
  const [termDays, setTermDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  async function load() {
    const [subsRes, vendorsRes] = await Promise.all([
      fetch("/api/subscriptions", { cache: "no-store" }),
      fetch("/api/energy/nearby?lat=22.7&lng=75.8&radius=25", { cache: "no-store" }),
    ]);
    const subsData = await subsRes.json();
    const vendorsData = await vendorsRes.json();
    setPlans(subsData.subscriptions ?? []);
    setVendors(Array.isArray(vendorsData) ? vendorsData : []);
    if (!selectedVendor && Array.isArray(vendorsData) && vendorsData.length > 0) setSelectedVendor(vendorsData[0].id);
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
      const vendor = vendors.find((v) => v.id === selectedVendor);
      if (!vendor) {
        setStatus("Select vendor first.");
        return;
      }
      const unitPrice = Number(vendor.dynamic_price_per_kwh ?? (vendor.price / vendor.kwh));
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listing_id: vendor.id,
          kwh_per_day: kwhPerDay,
          term_days: termDays,
          price: unitPrice,
        }),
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
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <select value={selectedVendor} onChange={(e) => setSelectedVendor(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.type} • {v.kwh} kWh • ₹{(v.dynamic_price_per_kwh ?? (v.price / v.kwh)).toFixed(2)}/kWh</option>
            ))}
          </select>
          <input type="number" min={1} value={kwhPerDay} onChange={(e) => setKwhPerDay(Number(e.target.value))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="kWh/day" />
          <input type="number" min={1} value={termDays} onChange={(e) => setTermDays(Number(e.target.value))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Term days" />
          <button
            onClick={addSubscription}
            disabled={loading}
            className="min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Adding..." : "Add Subscription"}
          </button>
        </div>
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
                <p className="text-sm text-slate-600">₹{plan.price}/unit • {plan.term_days ?? 30} days</p>
                <p className="text-xs text-slate-500">Total debited ₹{Number(plan.total_amount ?? 0).toFixed(2)}</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-800">{plan.status}</span>
            </motion.div>
          ))}
          {plans.length === 0 && <p className="text-sm text-slate-600">No plans yet.</p>}
        </div>
        {status && <p className="mt-2 text-sm text-emerald-700">{status}</p>}
      </div>
    </div>
  );
}
