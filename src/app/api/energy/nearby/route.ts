import { NextRequest, NextResponse } from "next/server";
import { findActiveListings, listProfilesByIds } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getDemandIndex, getFieldPriorityLabel, getFieldPriorityMultiplier } from "@/lib/demand-model";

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
    const session = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get("lat") ?? "22.7");
    const lng = parseFloat(searchParams.get("lng") ?? "75.8");
    const radiusKm = parseFloat(searchParams.get("radius") ?? "5");
    const type = searchParams.get("type");
    const minKwh = searchParams.get("min_kwh");
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();

    const listings = await findActiveListings({
      type,
      minKwh: minKwh ? Number(minKwh) : null,
    });

    const producerIds = Array.from(new Set(listings.map((l) => l.producer_id)));
    const producerProfiles = await listProfilesByIds(producerIds);
    const producerById = new Map(producerProfiles.map((x) => [x.id, x]));
    const buyerProfile = session ? await listProfilesByIds([session.userId]) : [];
    const buyerField = buyerProfile[0]?.workspace_field ?? "other";

    const demandIndex = getDemandIndex();
    const fieldMultiplier = getFieldPriorityMultiplier(buyerField);
    const fieldLabel = getFieldPriorityLabel(buyerField);

    const filtered = listings.filter((l) => {
      const dist = haversine(lat, lng, Number(l.lat), Number(l.lng));
      if (dist > radiusKm) return false;
      if (!query) return true;
      const producer = producerById.get(l.producer_id);
      const hay = `${l.type} ${producer?.email ?? ""} ${producer?.location ?? ""}`.toLowerCase();
      return hay.includes(query);
    }).map((listing) => {
      const perUnit = Number(listing.price) / Number(listing.kwh);
      const dynamicPerUnit = Number((perUnit * demandIndex * fieldMultiplier).toFixed(2));
      const producer = producerById.get(listing.producer_id);
      return {
        ...listing,
        price: Number((dynamicPerUnit * Number(listing.kwh)).toFixed(2)),
        dynamic_price_per_kwh: dynamicPerUnit,
        demand_index: demandIndex,
        priority_score: fieldMultiplier,
        priority_label: fieldLabel,
        producer_contact: {
          mobile: producer?.mobile ?? null,
          whatsapp: producer?.whatsapp ?? null,
          upi_id: producer?.upi_id ?? null,
          location: producer?.location ?? null,
        },
      };
    });

    return NextResponse.json(filtered);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to fetch listings" }, { status: 500 });
  }
}
