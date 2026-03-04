import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addWalletLedger, createInvestment, getProfile, upsertProfile } from "@/lib/db";
import { getProjectLiveMetrics } from "@/lib/invest-market";
import { mongoFindOne, mongoUpdateOne } from "@/lib/mongo";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { project_id, units } = (await request.json()) as { project_id?: string; units?: number };
    if (!project_id || !units || Number(units) <= 0) {
      return NextResponse.json({ error: "project_id and units are required" }, { status: 400 });
    }

    const market = getProjectLiveMetrics(project_id);
    if (!market) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const position = await mongoFindOne<{ units: number; invested: number }>(
      "investment_positions",
      { investor_id: session.userId, project_id }
    );
    if (!position || Number(position.units) < Number(units)) {
      return NextResponse.json({ error: "Not enough units to sell" }, { status: 400 });
    }

    const proceeds = Number((Number(units) * Number(market.unitPrice)).toFixed(2));
    const profile = await getProfile(session.userId);
    await upsertProfile(session.userId, { rupees: Number(profile?.rupees ?? 0) + proceeds });
    await addWalletLedger({
      user_id: session.userId,
      type: "credit",
      amount: proceeds,
      category: "invest_sell",
      ref_id: project_id,
      note: `${market.name} sell`,
    });

    await mongoUpdateOne(
      "investment_positions",
      { investor_id: session.userId, project_id },
      {
        $set: {
          units: Number((Number(position.units) - Number(units)).toFixed(6)),
          invested: Math.max(0, Number((Number(position.invested) - proceeds).toFixed(2))),
          updated_at: new Date().toISOString(),
        },
      }
    );

    await createInvestment({
      investor_id: session.userId,
      project_id,
      amount: proceeds,
      roi: market.roi,
      gateway_ref: `SELL-${randomUUID().slice(0, 8).toUpperCase()}`,
      payment_method: "wallet",
      side: "sell",
      units: Number(units),
    });

    return NextResponse.json({ ok: true, proceeds });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sell failed" }, { status: 500 });
  }
}
