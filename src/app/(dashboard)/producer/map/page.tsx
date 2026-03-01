"use client";

import { useEffect, useState } from "react";
import { EnergyMap } from "@/components/map/EnergyMap";
import type { EnergyListing } from "@/lib/types";

export default function ProducerMapPage() {
  const [listings, setListings] = useState<EnergyListing[]>([]);
  const [center, setCenter] = useState<[number, number]>([22.7, 75.8]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;

    const load = (lat: number, lng: number) => {
      fetch(`/api/energy/nearby?lat=${lat}&lng=${lng}&radius=5`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!active) return;
          if (Array.isArray(d)) {
            setListings(d);
            setUpdatedAt(new Date());
          }
        })
        .catch(() => {});
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setCenter(coords);
          load(coords[0], coords[1]);
        },
        () => load(22.7, 75.8)
      );
    } else {
      load(22.7, 75.8);
    }

    const id = setInterval(() => load(center[0], center[1]), 9000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [center]);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">Buyers Geo Operations</h1>
      <p className="text-sm text-slate-600">
        5km discovery radius • factories, hospitals, residential clusters
        {updatedAt ? ` • Last sync ${updatedAt.toLocaleTimeString()}` : ""}
      </p>
      <div className="h-[500px] overflow-hidden rounded-xl border border-yellow-200 bg-white shadow-sm">
        <EnergyMap
          listings={listings}
          center={center}
          onListingClick={(l) => alert(`${l.type} ${l.kwh} kWh @ ₹${l.price}`)}
        />
      </div>
      <div className="rounded-xl border border-yellow-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Nearby buyer opportunities</h2>
        <p className="mt-2 text-sm text-slate-600">
          {listings.length === 0
            ? "No buyers visible yet. Create a listing to attract buyers."
            : `${listings.length} active opportunities in your zone.`}
        </p>
      </div>
    </div>
  );
}
