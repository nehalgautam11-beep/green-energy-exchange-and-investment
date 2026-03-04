import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addWalletLedger, createSubscription, ensureProfile, findListingById, getProfile, listSubscriptionsByConsumer, upsertProfile } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ subscriptions: [] });

  const subscriptions = await listSubscriptionsByConsumer(session.userId);
  return NextResponse.json({ subscriptions });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { kwh_per_day, price, listing_id, term_days = 30 } = (await request.json()) as {
      kwh_per_day?: number;
      price?: number;
      listing_id?: string;
      term_days?: number;
    };
    if (!kwh_per_day || !price || !listing_id) {
      return NextResponse.json({ error: "listing_id, kwh_per_day and price are required" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);
    const profile = await getProfile(session.userId);
    const listing = await findListingById(listing_id);
    if (!listing) return NextResponse.json({ error: "Vendor listing not found" }, { status: 404 });

    const totalAmount = Number(kwh_per_day) * Number(price) * Math.max(1, Number(term_days));
    if (Number(profile?.rupees ?? 0) < totalAmount) {
      return NextResponse.json({ error: "Insufficient wallet balance for subscription." }, { status: 400 });
    }

    const created = await createSubscription({
      consumer_id: session.userId,
      listing_id,
      kwh_per_day: Number(kwh_per_day),
      term_days: Math.max(1, Number(term_days)),
      price: Number(price),
      total_amount: totalAmount,
      status: "active",
    });

    await upsertProfile(session.userId, { rupees: Number(profile?.rupees ?? 0) - totalAmount });
    await addWalletLedger({
      user_id: session.userId,
      type: "debit",
      amount: totalAmount,
      category: "subscription",
      ref_id: created.id,
      note: "Subscription booked",
    });

    return NextResponse.json(created);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to create subscription" }, { status: 500 });
  }
}
