import { NextResponse } from "next/server";
import { addWalletLedger, findListingById, findTradeById, getProfile, updateListingById, updateTradeById, upsertProfile } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { trade_id } = (await request.json()) as { trade_id?: string };
    if (!trade_id) return NextResponse.json({ error: "trade_id is required" }, { status: 400 });

    const trade = await findTradeById(trade_id);
    if (!trade) return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    if (trade.buyer_id !== session.userId) {
      return NextResponse.json({ error: "Only buyer can cancel this order" }, { status: 403 });
    }
    if (trade.status !== "pending") {
      return NextResponse.json({ error: "Only pending orders can be cancelled" }, { status: 400 });
    }

    await updateTradeById(trade.id, { status: "cancelled", cancelled_at: new Date().toISOString() });
    const listing = await findListingById(trade.listing_id);
    if (listing) {
      const restoredKwh = Number(listing.kwh) + Number(trade.kwh);
      await updateListingById(listing.id, { kwh: restoredKwh, status: "active" });
    }

    if (Number(trade.wallet_paid ?? 0) > 0) {
      const buyer = await getProfile(trade.buyer_id);
      const refunded = Number(buyer?.rupees ?? 0) + Number(trade.wallet_paid ?? 0);
      await upsertProfile(trade.buyer_id, { rupees: refunded });
      await addWalletLedger({
        user_id: trade.buyer_id,
        type: "credit",
        amount: Number(trade.wallet_paid ?? 0),
        category: "trade_refund",
        ref_id: trade.id,
        note: "Refund for cancelled order",
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to cancel order" }, { status: 500 });
  }
}
