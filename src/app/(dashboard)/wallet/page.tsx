"use client";

import { useEffect, useState } from "react";
import { ConnectWallet } from "@/components/wallet/ConnectWallet";
import { motion } from "framer-motion";
import { useWalletStore } from "@/stores/useWalletStore";

export default function WalletPage() {
  const { kwhBalance, rupees, carbonCredits, setBalances } = useWalletStore();
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await fetch("/api/wallet/balance", { cache: "no-store" });
        const d = await res.json();
        if (!active) return;
        setBalances({
          kwhBalance: d.kwh_balance ?? 0,
          rupees: d.rupees ?? 0,
          carbonCredits: d.carbon_credits ?? 0,
        });
        setUpdatedAt(new Date());
      } catch {
        if (!active) return;
        setBalances({ kwhBalance: 120, rupees: 2400, carbonCredits: 96 });
      }
    };

    void load();
    const id = setInterval(load, 12000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [setBalances]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Wallet & Carbon Credits
      </h1>
      <p className="text-xs text-slate-500">{updatedAt ? `Auto-sync ${updatedAt.toLocaleTimeString()}` : "Syncing..."}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "kWh Balance", value: kwhBalance, icon: "⚡" },
          { label: "Rupees", value: `₹${rupees.toLocaleString()}`, icon: "💰" },
          { label: "Carbon Credits (kg)", value: carbonCredits, icon: "🌱" },
        ].map((s) => (
          <motion.div
            key={s.label}
            whileHover={{ scale: 1.02 }}
            className="rounded-xl border border-yellow-200 bg-white p-6 shadow-sm"
          >
            <span className="text-3xl">{s.icon}</span>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {s.value}
            </p>
            <p className="font-medium">{s.label}</p>
          </motion.div>
        ))}
      </div>
      <div className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">MetaMask Connect</h2>
        <p className="mt-2 text-sm text-slate-600">
          Connect wallet for EnergyToken (1 token = 1 kWh) and CarbonToken transfers. Polygon Amoy testnet.
        </p>
        <div className="mt-4">
          <ConnectWallet />
        </div>
      </div>
    </div>
  );
}
