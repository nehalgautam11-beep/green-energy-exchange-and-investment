import { NextResponse } from "next/server";
import { createTrade, ensureProfile, findListingById, incrementPlatformStats, updateListingById } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { listing_id, kwh, tx_hash, buyer_wallet_address } = body as {
      listing_id: string;
      kwh: number;
      tx_hash?: string;
      buyer_wallet_address?: string;
    };

    if (!listing_id || !kwh) {
      return NextResponse.json({ error: "Missing listing_id or kwh" }, { status: 400 });
    }

    const listing = await findListingById(listing_id);
    if (!listing || listing.status !== "active" || Number(listing.kwh) < Number(kwh)) {
      return NextResponse.json({ error: "Listing not found or insufficient kwh" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);

    const price = (Number(listing.price) / Number(listing.kwh)) * Number(kwh);
    const subsidyEligible = Number(kwh) >= 100 && listing.type !== "solar";

    const trade = await createTrade({
      listing_id,
      buyer_id: session.userId,
      kwh: Number(kwh),
      price,
      tx_hash: tx_hash ?? `0x${Buffer.from(Date.now().toString()).toString("hex")}`,
      subsidy_eligible: subsidyEligible,
      buyer_wallet_address: buyer_wallet_address ?? null,
    });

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
