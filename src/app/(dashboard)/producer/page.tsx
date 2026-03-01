"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";

const generationData = [
  { hour: "06:00", kwh: 8 },
  { hour: "09:00", kwh: 26 },
  { hour: "12:00", kwh: 44 },
  { hour: "15:00", kwh: 31 },
  { hour: "18:00", kwh: 12 },
];

export default function ProducerDashboard() {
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
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="font-medium text-slate-800">Factory A17</p>
              <p className="text-slate-500">210 kWh • ETA 14 mins</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="font-medium text-slate-800">Hospital C2</p>
              <p className="text-slate-500">96 kWh • ETA 22 mins</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="font-medium text-slate-800">Retail Cluster B</p>
              <p className="text-slate-500">143 kWh • ETA 31 mins</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
