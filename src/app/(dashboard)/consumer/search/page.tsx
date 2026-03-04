"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { parseEther } from "viem";
import { polygonAmoy } from "wagmi/chains";
import { useAccount, useChainId, useSendTransaction, useSwitchChain } from "wagmi";
import type { EnergyListing } from "@/lib/types";
import { buildWhatsappLink } from "@/lib/whatsapp";

export default function SearchEnergyPage() {
  const [kwh, setKwh] = useState(500);
  const [query, setQuery] = useState("");
  const [payMode, setPayMode] = useState<"wallet" | "self">("wallet");
  const [listings, setListings] = useState<EnergyListing[]>([]);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [sessionUser, setSessionUser] = useState<{ email?: string; mobile?: string; location?: string } | null>(null);
  const router = useRouter();

  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();

  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLng(pos.coords.longitude);
        },
        () => {
          setLat(22.7);
          setLng(75.8);
        }
      );
    } else {
      setLat(22.7);
      setLng(75.8);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSessionUser(d.user ?? null))
      .catch(() => setSessionUser(null));
  }, []);

  useEffect(() => {
    if (lat == null || lng == null) return;
    let active = true;

    const load = async () => {
      try {
        const res = await fetch(`/api/energy/nearby?lat=${lat}&lng=${lng}&radius=5&min_kwh=${kwh}&q=${encodeURIComponent(query)}`, { cache: "no-store" });
        const d = await res.json();
        if (!active) return;
        if (Array.isArray(d)) {
          setListings(d);
          setUpdatedAt(new Date());
        }
      } catch {
        if (!active) return;
      }
    };

    void load();
    const id = setInterval(load, 7000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [kwh, lat, lng, query]);

  async function buy(listing: EnergyListing) {
    const warning = window.confirm(`You are about to place an order for ${Math.min(kwh, listing.kwh)} kWh. Continue?`);
    if (!warning) return;
    setLoading(true);
    setTxStatus("");

    let txHash: string | undefined;

    try {
      if (isConnected && address) {
        try {
          if (chainId !== polygonAmoy.id && switchChainAsync) {
            await switchChainAsync({ chainId: polygonAmoy.id });
          }

          setTxStatus("Submitting blockchain settlement...");
          txHash = await sendTransactionAsync({
            to: "0x000000000000000000000000000000000000dEaD",
            value: parseEther("0.000001"),
          });
          setTxStatus(`On-chain tx submitted: ${txHash.slice(0, 10)}...`);
        } catch {
          setTxStatus("Blockchain settlement skipped. Processing off-chain order.");
        }
      }

      const res = await fetch("/api/trade/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listing_id: listing.id,
          kwh: Math.min(kwh, listing.kwh),
          tx_hash: txHash,
          buyer_wallet_address: address,
          pay_by_wallet: payMode === "wallet",
        }),
      });

      if (res.ok) {
        router.push("/consumer/orders");
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to buy");
      }
    } catch {
      alert("Buy failed due to server/network issue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Need Energy NOW
      </h1>
      <div className="flex flex-wrap gap-4">
        <input
          type="number"
          placeholder="kWh needed"
          value={kwh}
          onChange={(e) => setKwh(Number(e.target.value))}
          className="min-h-[48px] w-48 rounded-lg border border-slate-300 bg-white px-4"
        />
        <input
          type="text"
          placeholder="Search by energy type/vendor/location"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-[48px] w-72 rounded-lg border border-slate-300 bg-white px-4"
        />
        <select value={payMode} onChange={(e) => setPayMode(e.target.value as "wallet" | "self")} className="min-h-[48px] rounded-lg border border-slate-300 bg-white px-3">
          <option value="wallet">Pay by wallet</option>
          <option value="self">I'll pay myself</option>
        </select>
        <button
          onClick={() => setKwh(kwh)}
          className="min-h-[48px] rounded-lg bg-emerald-600 px-6 text-white hover:bg-emerald-700"
        >
          Search
        </button>
      </div>
      <p className="text-sm text-slate-600">
        {lat == null ? "Locating you..." : `${listings.length} sellers found within 5km`}
      </p>
      <p className="text-xs text-slate-500">{updatedAt ? `Auto-sync ${updatedAt.toLocaleTimeString()}` : "Syncing listings..."}</p>
      {txStatus && <p className="text-xs text-emerald-700">{txStatus}</p>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => (
          <motion.div
            key={l.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm"
          >
            <p className="font-medium capitalize">{l.type}</p>
            <p className="text-2xl font-bold text-slate-900">{l.kwh} kWh</p>
            <p className="text-sm">₹{(l.dynamic_price_per_kwh ?? (l.price / l.kwh)).toFixed(2)}/unit</p>
            <p className="text-xs text-slate-600">
              {l.carbon_credits} kg CO₂ credits
            </p>
            <p className="text-xs text-amber-700">Demand index: {(l.demand_index ?? 1).toFixed(2)} • Priority score: {(l.priority_score ?? 1).toFixed(2)}</p>
            <p className="text-xs text-slate-600">{l.producer_contact?.location ?? "Producer location unavailable"}</p>
            <div className="mt-2 flex gap-2">
              {l.producer_contact?.upi_id && (
                <a
                  href={`upi://pay?pa=${encodeURIComponent(l.producer_contact.upi_id)}&pn=EnergyProducer&am=${encodeURIComponent(((l.dynamic_price_per_kwh ?? (l.price / l.kwh)) * Math.min(kwh, l.kwh)).toFixed(2))}&tn=${encodeURIComponent("Energy order settlement")}&cu=INR`}
                  className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800"
                >
                  Pay via UPI
                </a>
              )}
              {l.producer_contact?.whatsapp && (
                (() => {
                  const link = buildWhatsappLink(
                    l.producer_contact?.whatsapp,
                    `Order request: ${Math.min(kwh, l.kwh)} kWh. Buyer: ${sessionUser?.email ?? "consumer"}. Contact: ${sessionUser?.mobile ?? "NA"}. Location: ${sessionUser?.location ?? "NA"}.`
                  );
                  if (!link) return <span className="text-xs text-slate-400">Invalid WhatsApp</span>;
                  return (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
                    >
                      Share on WhatsApp
                    </a>
                  );
                })()
              )}
            </div>
            <button
              onClick={() => buy(l)}
              disabled={loading}
              className="mt-4 min-h-[48px] w-full rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              One-Click Buy {isConnected ? "(On-chain)" : "(Off-chain)"}
            </button>
          </motion.div>
        ))}
        {lat != null && listings.length === 0 && (
          <p className="text-sm text-slate-600">
            No sellers match your criteria yet.
          </p>
        )}
      </div>
    </div>
  );
}
