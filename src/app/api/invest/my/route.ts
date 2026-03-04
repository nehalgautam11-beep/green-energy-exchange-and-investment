import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listInvestmentsByInvestor } from "@/lib/db";
import { mongoFind } from "@/lib/mongo";
import { getProjectLiveMetrics } from "@/lib/invest-market";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ investments: [] });

  const investments = await listInvestmentsByInvestor(session.userId, 200);
  const positions = await mongoFind<{ project_id: string; units: number; invested: number }>(
    "investment_positions",
    { investor_id: session.userId },
    { projection: { _id: 0, project_id: 1, units: 1, invested: 1 }, limit: 200 }
  );
  const enriched = positions.map((p) => {
    const live = getProjectLiveMetrics(p.project_id);
    const currentValue = live ? Number((Number(p.units) * Number(live.unitPrice)).toFixed(2)) : Number(p.invested);
    return {
      ...p,
      live_price: live?.unitPrice ?? null,
      live_roi: live?.roi ?? null,
      current_value: currentValue,
      pnl: Number((currentValue - Number(p.invested)).toFixed(2)),
      project_name: live?.name ?? p.project_id,
    };
  });
  return NextResponse.json({ investments, positions: enriched });
}
