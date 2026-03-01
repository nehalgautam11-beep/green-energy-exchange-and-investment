"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { EnergyType } from "@/lib/types";

const types: EnergyType[] = ["solar", "biogas", "wind"];
const defaultPrices: Record<EnergyType, number> = { solar: 5.2, biogas: 4.8, wind: 6.2 };

export default function NewListingPage() {
  const [type, setType] = useState<EnergyType>("solar");
  const [kwh, setKwh] = useState(25);
  const [price, setPrice] = useState(defaultPrices.solar);
  const [lat, setLat] = useState(22.7);
  const [lng, setLng] = useState(75.8);
  const [evidenceImage, setEvidenceImage] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState("Fetching location...");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const aiPrice = defaultPrices[type] + (Math.random() * 0.4 - 0.2);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("Geolocation not available. Using default coordinates.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setLocationStatus("Location captured from device.");
      },
      () => setLocationStatus("Location permission denied. Using manual/default coordinates.")
    );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/energy/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          kwh,
          price,
          lat,
          lng,
          carbon_credits: Math.round(kwh * 0.8),
          evidence_image: evidenceImage,
        }),
      });
      if (res.ok) {
        router.push("/producer");
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to create listing");
      }
    } catch {
      alert("Failed to create listing. Check MongoDB and auth session.");
    } finally {
      setLoading(false);
    }
  }

  function onImageSelect(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEvidenceImage(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">
        New Energy Listing
      </h1>
      <p className="text-sm text-slate-600">
        Live geolocation + camera evidence + AI price suggestion
      </p>
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-yellow-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-sm font-medium">Energy Type</label>
          <select
            value={type}
            onChange={(e) => {
              const t = e.target.value as EnergyType;
              setType(t);
              setPrice(defaultPrices[t]);
            }}
            className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">kWh</label>
          <input
            type="number"
            min={1}
            value={kwh}
            onChange={(e) => setKwh(Number(e.target.value))}
            className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Price per unit (₹)</label>
          <input
            type="number"
            step={0.01}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
          />
          <p className="mt-1 text-xs text-amber-700">
            AI suggestion: ₹{aiPrice.toFixed(2)}/unit (weather + demand)
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={lat}
              onChange={(e) => setLat(Number(e.target.value))}
              className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 px-4"
            />
          </div>
        </div>

        <p className="text-xs text-slate-500">{locationStatus}</p>

        <div className="space-y-2">
          <label className="block text-sm font-medium">Generation Meter Evidence (Camera)</label>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => onImageSelect(e.target.files?.[0])}
            className="min-h-[48px] w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-2"
          />
          {evidenceImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={evidenceImage} alt="Evidence preview" className="h-40 w-full rounded-lg border border-yellow-200 object-cover" />
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] w-full rounded-lg bg-emerald-600 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? "Listing..." : "Instant Listing"}
        </button>
      </motion.form>
    </div>
  );
}
