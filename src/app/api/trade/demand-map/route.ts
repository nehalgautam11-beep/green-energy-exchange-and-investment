import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { findTradesByProducer, listListingsByIds, listListingsByProducer, listProfilesByIds, listSubscriptionsByListingIds } from "@/lib/db";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ buyers: [] }, { status: 401 });

    const [orders, producerListings] = await Promise.all([
      findTradesByProducer(session.userId, ["pending", "completed"], 300),
      listListingsByProducer(session.userId, 500),
    ]);
    const listingIds = Array.from(new Set([
      ...orders.map((x) => x.listing_id),
      ...producerListings.map((x) => x.id),
    ]));
    const subscriptions = await listSubscriptionsByListingIds(listingIds, 500);
    const buyerIds = Array.from(new Set([
      ...orders.map((x) => x.buyer_id),
      ...subscriptions.map((x) => x.consumer_id),
    ]));
    const [listings, buyers] = await Promise.all([listListingsByIds(listingIds), listProfilesByIds(buyerIds)]);
    const listingById = new Map(listings.map((x) => [x.id, x]));
    const buyerById = new Map(buyers.map((x) => [x.id, x]));
    const fromTrades = orders.map((o) => {
      const listing = listingById.get(o.listing_id);
      const buyer = buyerById.get(o.buyer_id);
      return {
        id: o.id,
        lat: listing?.lat ?? 22.7,
        lng: listing?.lng ?? 75.8,
        kwh: o.kwh,
        price: o.price,
        status: o.status,
        email: buyer?.email ?? null,
        whatsapp: buyer?.whatsapp ?? null,
        workspace_field: buyer?.workspace_field ?? "other",
      };
    });
    const fromSubs = subscriptions.map((s) => {
      const listing = listingById.get(s.listing_id ?? "");
      const buyer = buyerById.get(s.consumer_id);
      return {
        id: `sub_${s.id}`,
        lat: listing?.lat ?? 22.7,
        lng: listing?.lng ?? 75.8,
        kwh: Number(s.kwh_per_day ?? 0),
        price: Number(s.total_amount ?? s.price),
        status: s.status,
        email: buyer?.email ?? null,
        whatsapp: buyer?.whatsapp ?? null,
        workspace_field: buyer?.workspace_field ?? "other",
      };
    });
    const unique = new Map<string, {
      id: string;
      lat: number;
      lng: number;
      kwh: number;
      price: number;
      status: string;
      email: string | null;
      whatsapp: string | null;
      workspace_field: string;
    }>();
    [...fromTrades, ...fromSubs].forEach((x) => unique.set(x.id, x));

    return NextResponse.json({
      buyers: Array.from(unique.values()),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to fetch buyers map" }, { status: 500 });
  }
}
