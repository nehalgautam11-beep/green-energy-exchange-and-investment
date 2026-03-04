import { NextResponse } from "next/server";
import { findTradeById, updateTradeById } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { trade_id } = (await request.json()) as { trade_id?: string };
    if (!trade_id) return NextResponse.json({ error: "trade_id is required" }, { status: 400 });

    const trade = await findTradeById(trade_id);
    if (!trade) return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    if (trade.buyer_id !== session.userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (trade.status === "pending") return NextResponse.json({ error: "Cancel pending order first" }, { status: 400 });

    await updateTradeById(trade.id, { deleted_by_buyer: true });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to delete order" }, { status: 500 });
  }
}

