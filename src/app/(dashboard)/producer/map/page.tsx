"use client";

import { useEffect, useState } from "react";
import { EnergyMap } from "@/components/map/EnergyMap";
import type { EnergyListing } from "@/lib/types";
import { buildWhatsappLink } from "@/lib/whatsapp";

export default function ProducerMapPage() {
  const [listings, setListings] = useState<EnergyListing[]>([]);
  const [buyerOps, setBuyerOps] = useState<Array<{ id: string; email?: string | null; whatsapp?: string | null; workspace_field?: string | null; kwh: number; price: number; status: string }>>([]);
  const [center, setCenter] = useState<[number, number]>([22.7, 75.8]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [scanStatus, setScanStatus] = useState("Scanning location...");

  function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
    const R = 6371;
    const dLat = (bLat - aLat) * Math.PI / 180;
    const dLng = (bLng - aLng) * Math.PI / 180;
    const p =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(p), Math.sqrt(1 - p));
  }

  useEffect(() => {
    let active = true;
    let currentCenter: [number, number] = center;

    const load = () => {
      fetch("/api/trade/demand-map", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!active) return;
          const buyers = Array.isArray(d.buyers) ? d.buyers : [];
          setBuyerOps(buyers);
          setListings(buyers.map((b: { id: string; kwh: number; price: number; lat: number; lng: number; status: string }) => ({
            id: b.id,
            producer_id: "buyer-demand",
            type: "solar",
            kwh: Number(b.kwh ?? 0),
            price: Number(b.price ?? 0),
            lat: Number(b.lat ?? currentCenter[0]),
            lng: Number(b.lng ?? currentCenter[1]),
            carbon_credits: 0,
            status: b.status === "completed" ? "sold" : "active",
          })));
          setUpdatedAt(new Date());
        })
        .catch(() => { });
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          currentCenter = coords;
          setCenter(coords);
          setScanStatus(`Location locked at ${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}`);
          load();
        },
        () => {
          setScanStatus("Location permission denied. Using default map center.");
          load();
        }
      );
    } else {
      setScanStatus("Geolocation unavailable. Using default map center.");
      load();
    }

    const id = setInterval(() => load(), 9000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">Buyers Geo Operations</h1>
      <p className="text-sm text-slate-600">
        5km discovery radius • factories, hospitals, residential clusters
        {updatedAt ? ` • Last sync ${updatedAt.toLocaleTimeString()}` : ""}
      </p>
      <p className="text-xs text-slate-500">{scanStatus}</p>
      <div className="h-[500px] overflow-hidden rounded-xl border border-yellow-200 bg-white shadow-sm">
        <EnergyMap
          listings={listings}
          center={center}
          onListingClick={() => { }}
        />
      </div>
      <div className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Nearby buyer opportunities</h2>
        <p className="mt-2 text-sm text-slate-600">
          {listings.length === 0
            ? "No buyers visible yet. Create a listing to attract buyers."
            : `${buyerOps.length} buyer opportunities in your zone.`}
        </p>
        <div className="mt-3 space-y-2">
          {buyerOps
            .map((b) => ({
              ...b,
              distance_km: distanceKm(center[0], center[1], Number((listings.find((x) => x.id === b.id)?.lat ?? center[0])), Number((listings.find((x) => x.id === b.id)?.lng ?? center[1]))),
            }))
            .sort((a, b) => a.distance_km - b.distance_km)
            .slice(0, 8)
            .map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm">
              <div>
                <p className="font-medium text-slate-800">{b.email ?? "Buyer"}</p>
                <p className="text-slate-500">{b.kwh} kWh • ₹{b.price.toFixed(2)} • {b.workspace_field ?? "other"} • {b.distance_km.toFixed(2)} km away</p>
              </div>
              {b.whatsapp ? (
                (() => {
                  const link = buildWhatsappLink(b.whatsapp, `Offer from producer: We can fulfill ${b.kwh} kWh for your requirement.`);
                  if (!link) return <span className="text-xs text-slate-400">Invalid WhatsApp</span>;
                  return (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
                    >
                      WhatsApp Offer
                    </a>
                  );
                })()
              ) : (
                <span className="text-xs text-slate-400">No WhatsApp</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
