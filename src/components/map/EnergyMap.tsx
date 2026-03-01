"use client";

import { useEffect, useRef } from "react";
import type { EnergyListing } from "@/lib/types";

interface EnergyMapProps {
  listings: EnergyListing[];
  center?: [number, number];
  onListingClick?: (listing: EnergyListing) => void;
  className?: string;
}

export function EnergyMap({ listings, center = [22.7, 75.8], onListingClick, className = "" }: EnergyMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current) return;

    let map: L.Map | null = null;
    const markers: L.Marker[] = [];

    import("leaflet").then((L) => {
      map = L.default.map(mapRef.current!).setView(center, 12);
      L.default.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const icon = L.default.divIcon({
        className: "energy-marker",
        html: '<div class="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow"></div>',
        iconSize: [16, 16],
      });

      listings.forEach((l) => {
        const m = L.default.marker([l.lat, l.lng], { icon })
          .addTo(map!)
          .on("click", () => onListingClick?.(l));
        markers.push(m);
      });
    });

    return () => {
      markers.forEach((m) => m.remove());
      map?.remove();
    };
  }, [listings, center[0], center[1], onListingClick]);

  return <div ref={mapRef} className={`h-full min-h-[300px] rounded-xl ${className}`} />;
}
