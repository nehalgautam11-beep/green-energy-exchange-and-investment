import { NextRequest, NextResponse } from "next/server";
import { findActiveListings } from "@/lib/db";

const EARTH_RADIUS_KM = 6371;
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get("lat") ?? "22.7");
    const lng = parseFloat(searchParams.get("lng") ?? "75.8");
    const radiusKm = parseFloat(searchParams.get("radius") ?? "5");
    const type = searchParams.get("type");
    const minKwh = searchParams.get("min_kwh");

    const listings = await findActiveListings({
      type,
      minKwh: minKwh ? Number(minKwh) : null,
    });

    const filtered = listings.filter((l) => {
      const dist = haversine(lat, lng, Number(l.lat), Number(l.lng));
      return dist <= radiusKm;
    });

    return NextResponse.json(filtered);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to fetch listings" }, { status: 500 });
  }
}
