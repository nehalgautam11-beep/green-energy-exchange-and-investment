"use client";

import { useState } from "react";
import { motion } from "framer-motion";

const nfts = [
  { id: "2314", name: "Biogas Certificate #2314", project: "Biogas #456" },
  { id: "2315", name: "Solar Certificate #2315", project: "Solar #12" },
];

export default function NFTSPage() {
  const [status, setStatus] = useState("");

  function transfer(id: string) {
    setStatus(`Transfer request initiated for NFT ${id}.`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Energy NFTs</h1>
      <p className="text-sm text-slate-600">ERC-721 certificates on Polygon.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {nfts.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm"
          >
            <div className="flex h-24 items-center justify-center rounded-lg bg-amber-50">
              <span className="text-4xl">🎫</span>
            </div>
            <p className="mt-2 font-medium text-slate-900">{n.name}</p>
            <p className="text-sm text-slate-600">{n.project}</p>
            <button onClick={() => transfer(n.id)} className="mt-3 rounded-md border border-emerald-300 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50">Transfer NFT</button>
          </motion.div>
        ))}
      </div>
      {status && <p className="text-sm text-emerald-700">{status}</p>}
    </div>
  );
}
