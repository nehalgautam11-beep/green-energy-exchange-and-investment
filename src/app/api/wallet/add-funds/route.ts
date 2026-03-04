import { NextResponse } from "next/server";
import { addWalletLedger, ensureProfile, getProfile, upsertProfile } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { amount } = (await request.json()) as { amount?: number };
    const addAmount = Number(amount ?? 0);
    if (!Number.isFinite(addAmount) || addAmount <= 0) {
      return NextResponse.json({ error: "Valid amount is required" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);
    const profile = await getProfile(session.userId);
    const updated = Number(profile?.rupees ?? 0) + addAmount;
    await upsertProfile(session.userId, { rupees: updated });
    await addWalletLedger({
      user_id: session.userId,
      type: "credit",
      amount: addAmount,
      category: "wallet_topup_virtual",
      note: "Virtual wallet top-up",
    });

    return NextResponse.json({
      ok: true,
      rupees: updated,
      warning: "This is a virtual wallet for prototype/demo usage only.",
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to add funds" }, { status: 500 });
  }
}

