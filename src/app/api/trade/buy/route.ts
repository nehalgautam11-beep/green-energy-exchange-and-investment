import { NextResponse } from "next/server";
import { addWalletLedger, createFraudAlert, createTrade, ensureProfile, findListingById, getProfile, incrementPlatformStats, updateListingById, upsertProfile } from "@/lib/db";
import { getDemandIndex, getFieldPriorityMultiplier } from "@/lib/demand-model";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { listing_id, kwh, tx_hash, buyer_wallet_address, pay_by_wallet } = body as {
      listing_id: string;
      kwh: number;
      tx_hash?: string;
      buyer_wallet_address?: string;
      pay_by_wallet?: boolean;
    };

    if (!listing_id || !kwh) {
      return NextResponse.json({ error: "Missing listing_id or kwh" }, { status: 400 });
    }

    const listing = await findListingById(listing_id);
    if (!listing || listing.status !== "active" || Number(listing.kwh) < Number(kwh)) {
      return NextResponse.json({ error: "Listing not found or insufficient kwh" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);
    const buyerProfile = await getProfile(session.userId);
    if (buyerProfile?.account_status === "suspended") {
      return NextResponse.json({ error: "Your account is suspended by compliance." }, { status: 403 });
    }

    const basePerKwh = Number(listing.price) / Number(listing.kwh);
    const demandMultiplier = getDemandIndex();
    const fieldMultiplier = getFieldPriorityMultiplier(buyerProfile?.workspace_field);
    const dynamicPerKwh = basePerKwh * demandMultiplier * fieldMultiplier;
    const price = dynamicPerKwh * Number(kwh);
    const subsidyEligible = Number(kwh) >= 100 && listing.type !== "solar";
    const walletDebit = pay_by_wallet ? Number(price) : 0;

    if (pay_by_wallet && Number(buyerProfile?.rupees ?? 0) < walletDebit) {
      await createFraudAlert({
        user_id: session.userId,
        email: session.email,
        category: "wallet",
        severity: "medium",
        reason: "Insufficient wallet balance during buy attempt",
        context: { listing_id, requested_kwh: kwh, required: walletDebit, available: Number(buyerProfile?.rupees ?? 0) },
      });
      return NextResponse.json({ error: "Insufficient wallet balance." }, { status: 400 });
    }

    const trade = await createTrade({
      listing_id,
      producer_id: listing.producer_id,
      buyer_id: session.userId,
      kwh: Number(kwh),
      price,
      tx_hash: tx_hash ?? `0x${Buffer.from(Date.now().toString()).toString("hex")}`,
      subsidy_eligible: subsidyEligible,
      status: "pending",
      completed_at: null,
      completed_by: null,
      settlement_ref: null,
      payment_mode: pay_by_wallet ? "wallet" : "self",
      wallet_paid: walletDebit,
      cancelled_at: null,
      deleted_by_buyer: false,
      buyer_wallet_address: buyer_wallet_address ?? null,
    });

    if (walletDebit > 0) {
      await upsertProfile(session.userId, {
        rupees: Number(buyerProfile?.rupees ?? 0) - walletDebit,
      });
      await addWalletLedger({
        user_id: session.userId,
        type: "debit",
        amount: walletDebit,
        category: "trade_buy",
        ref_id: trade.id,
        note: `Wallet payment for trade ${trade.id}`,
      });
    }

    const newKwh = Number(listing.kwh) - Number(kwh);
    await updateListingById(listing_id, {
      kwh: newKwh,
      status: newKwh <= 0 ? "sold" : "active",
    });

    await incrementPlatformStats({
      totalTrades: 1,
      subsidiesUnlocked: subsidyEligible ? Math.round(price * 0.1) : 0,
      co2Saved: Math.round(Number(kwh) * 0.3),
    });

    return NextResponse.json(trade);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to create trade" }, { status: 500 });
  }
}
