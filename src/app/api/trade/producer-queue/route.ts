import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureProfile, findTradesByProducer, listListingsByIds, listProfilesByIds } from "@/lib/db";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ orders: [] }, { status: 401 });

    await ensureProfile(session.userId, session.email);
    const orders = await findTradesByProducer(session.userId, ["pending", "completed"], 300);

    const listingIds = Array.from(new Set(orders.map((x) => x.listing_id)));
    const buyerIds = Array.from(new Set(orders.map((x) => x.buyer_id)));
    const [listings, buyers] = await Promise.all([
      listListingsByIds(listingIds),
      listProfilesByIds(buyerIds),
    ]);

    const listingById = new Map(listings.map((x) => [x.id, x]));
    const buyerById = new Map(buyers.map((x) => [x.id, x]));
    const priorityWeight: Record<string, number> = { hospital: 1, school: 2, factory: 3, retail: 4, residential: 5, other: 6 };

    const enriched = orders.map((order) => {
      const buyer = buyerById.get(order.buyer_id);
      const listing = listingById.get(order.listing_id);
      return {
        ...order,
        listing_type: listing?.type ?? "unknown",
        buyer: {
          id: order.buyer_id,
          email: buyer?.email ?? null,
          mobile: buyer?.mobile ?? null,
          whatsapp: buyer?.whatsapp ?? null,
          location: buyer?.location ?? null,
          workspace_field: buyer?.workspace_field ?? "other",
        },
      };
    });

    return NextResponse.json({
      orders: enriched.sort((a, b) => {
        const wa = priorityWeight[a.buyer.workspace_field ?? "other"] ?? 6;
        const wb = priorityWeight[b.buyer.workspace_field ?? "other"] ?? 6;
        if (wa !== wb) return wa - wb;
        return b.created_at.localeCompare(a.created_at);
      }),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to fetch producer queue" }, { status: 500 });
  }
}
