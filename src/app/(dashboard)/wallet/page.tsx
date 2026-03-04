"use client";

import { useEffect, useState } from "react";
import { ConnectWallet } from "@/components/wallet/ConnectWallet";
import { motion } from "framer-motion";
import { useWalletStore } from "@/stores/useWalletStore";

export default function WalletPage() {
  const { kwhBalance, rupees, carbonCredits, setBalances } = useWalletStore();
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [topup, setTopup] = useState(5000);
  const [status, setStatus] = useState("");
  const [ledger, setLedger] = useState<Array<{ id: string; type: string; amount: number; category: string; created_at: string }>>([]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [res, ledgerRes] = await Promise.all([
          fetch("/api/wallet/balance", { cache: "no-store" }),
          fetch("/api/wallet/ledger", { cache: "no-store" }),
        ]);
        const d = await res.json();
        const l = await ledgerRes.json();
        if (!active) return;
        setBalances({
          kwhBalance: d.kwh_balance ?? 0,
          rupees: d.rupees ?? 0,
          carbonCredits: d.carbon_credits ?? 0,
        });
        setLedger(l.entries ?? []);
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

  async function addFunds() {
    setStatus("");
    try {
      const res = await fetch("/api/wallet/add-funds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: topup }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error ?? "Failed to add funds.");
        return;
      }
      setBalances({ rupees: Number(data.rupees ?? 0) });
      setStatus(data.warning ?? "Funds added.");
    } catch {
      setStatus("Failed to add funds.");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Wallet & Carbon Credits
      </h1>
      <p className="text-xs text-slate-500">{updatedAt ? `Auto-sync ${updatedAt.toLocaleTimeString()}` : "Syncing..."}</p>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        This wallet is virtual for prototype simulation. No real money is transacted.
      </div>
      <div className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Add Money</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input type="number" min={1} value={topup} onChange={(e) => setTopup(Number(e.target.value))} className="min-h-[44px] rounded-lg border border-slate-300 px-3" />
          <button onClick={addFunds} className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700">Add to Wallet</button>
        </div>
        {status && <p className="mt-2 text-xs text-emerald-700">{status}</p>}
      </div>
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
      <div className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Wallet Ledger</h2>
        <div className="mt-3 space-y-2 text-sm">
          {ledger.slice(0, 8).map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
              <span>{entry.category}</span>
              <span className={entry.type === "debit" ? "text-red-700" : "text-emerald-700"}>
                {entry.type === "debit" ? "-" : "+"}₹{Number(entry.amount).toFixed(2)}
              </span>
            </div>
          ))}
          {ledger.length === 0 && <p className="text-slate-500">No wallet transactions yet.</p>}
        </div>
      </div>
    </div>
  );
}
