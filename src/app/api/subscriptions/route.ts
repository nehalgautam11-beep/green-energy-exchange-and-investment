import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createSubscription, ensureProfile, listSubscriptionsByConsumer } from "@/lib/db";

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
    const { kwh_per_day, price } = (await request.json()) as { kwh_per_day?: number; price?: number };
    if (!kwh_per_day || !price) {
      return NextResponse.json({ error: "kwh_per_day and price are required" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);
    const created = await createSubscription({
      consumer_id: session.userId,
      kwh_per_day: Number(kwh_per_day),
      price: Number(price),
      status: "active",
    });

    return NextResponse.json(created);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to create subscription" }, { status: 500 });
  }
}
