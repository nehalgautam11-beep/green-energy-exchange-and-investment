import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addWalletLedger, findTradeById, getProfile, incrementPlatformStats, markTradeCompleted, upsertProfile } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { trade_id } = (await request.json()) as { trade_id?: string };
    if (!trade_id) return NextResponse.json({ error: "trade_id is required" }, { status: 400 });

    const trade = await findTradeById(trade_id);
    if (!trade) return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    if (trade.producer_id !== session.userId) {
      return NextResponse.json({ error: "Only the assigned producer can complete this order" }, { status: 403 });
    }
    if (trade.status !== "pending") {
      return NextResponse.json({ error: "Trade is already settled or cancelled" }, { status: 400 });
    }

    const producerProfile = await getProfile(trade.producer_id);
    const buyerProfile = await getProfile(trade.buyer_id);

    await markTradeCompleted(trade.id, session.userId, `UPI_SETTLEMENT_${randomUUID().slice(0, 8)}`);

    await upsertProfile(trade.producer_id, {
      rupees: Number(producerProfile?.rupees ?? 0) + Number(trade.price),
      kwh_balance: Math.max(0, Number(producerProfile?.kwh_balance ?? 0) - Number(trade.kwh)),
      carbon_credits: Number(producerProfile?.carbon_credits ?? 0) + Math.round(Number(trade.kwh) * 0.2),
      role: "producer",
    });

    await upsertProfile(trade.buyer_id, {
      kwh_balance: Number(buyerProfile?.kwh_balance ?? 0) + Number(trade.kwh),
      carbon_credits: Number(buyerProfile?.carbon_credits ?? 0) + Math.round(Number(trade.kwh) * 0.1),
      role: "consumer",
    });

    await addWalletLedger({
      user_id: trade.producer_id,
      type: "credit",
      amount: Number(trade.price),
      category: "trade_sale",
      ref_id: trade.id,
      note: `Order completed (${trade.payment_mode ?? "self"})`,
    });

    await incrementPlatformStats({
      subsidiesUnlocked: trade.subsidy_eligible ? Math.round(Number(trade.price) * 0.1) : 0,
      co2Saved: Math.round(Number(trade.kwh) * 0.3),
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to complete trade" }, { status: 500 });
  }
}
