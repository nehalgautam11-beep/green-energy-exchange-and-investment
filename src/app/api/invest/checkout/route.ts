import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addWalletLedger, createFraudAlert, createInvestment, ensureProfile, getProfile, listInvestmentsByInvestor, upsertProfile } from "@/lib/db";
import { mongoFindOne, mongoUpdateOne } from "@/lib/mongo";
import { getProjectLiveMetrics } from "@/lib/invest-market";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { project_id, amount, payment_method = "card" } = (await request.json()) as {
      project_id?: string;
      amount?: number;
      payment_method?: string;
    };

    if (!project_id || !amount || amount <= 0) {
      return NextResponse.json({ error: "project_id and valid amount are required" }, { status: 400 });
    }

    const project = getProjectLiveMetrics(project_id);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    await ensureProfile(session.userId, session.email);
    const profile = await getProfile(session.userId);
    if (Number(profile?.rupees ?? 0) < Number(amount)) {
      await createFraudAlert({
        user_id: session.userId,
        email: session.email,
        category: "investment",
        severity: "low",
        reason: "Investment attempted with insufficient wallet balance",
        context: { project_id, amount, available: Number(profile?.rupees ?? 0) },
      });
      return NextResponse.json({ error: "Insufficient wallet balance." }, { status: 400 });
    }

    const gateway_ref = `GPAY-${randomUUID().slice(0, 8).toUpperCase()}`;
    const units = Number((Number(amount) / Number(project.unitPrice)).toFixed(6));
    const investment = await createInvestment({
      investor_id: session.userId,
      project_id,
      amount: Number(amount),
      roi: project.roi,
      gateway_ref,
      payment_method,
      side: "buy",
      units,
    });

    await upsertProfile(session.userId, {
      rupees: Number(profile?.rupees ?? 0) - Number(amount),
      role: "investor",
    });
    await addWalletLedger({
      user_id: session.userId,
      type: "debit",
      amount: Number(amount),
      category: "invest_buy",
      ref_id: investment.id,
      note: `${project.name} buy`,
    });

    const existingPosition = await mongoFindOne<{ project_id: string; units: number; invested: number }>(
      "investment_positions",
      { investor_id: session.userId, project_id }
    );
    await mongoUpdateOne(
      "investment_positions",
      { investor_id: session.userId, project_id },
      {
        $set: {
          investor_id: session.userId,
          project_id,
          units: Number((Number(existingPosition?.units ?? 0) + units).toFixed(6)),
          invested: Number((Number(existingPosition?.invested ?? 0) + Number(amount)).toFixed(2)),
          updated_at: new Date().toISOString(),
        },
        $setOnInsert: { id: randomUUID(), created_at: new Date().toISOString() },
      },
      { upsert: true }
    );

    return NextResponse.json({
      ok: true,
      gateway: "GreenPay Secure Checkout",
      gateway_ref,
      investment,
      message: `Wallet payment successful via ${payment_method}. Investment booked in ${project.name}.`,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Investment payment failed" }, { status: 500 });
  }
}

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ investments: [] });

  const investments = await listInvestmentsByInvestor(session.userId, 200);
  return NextResponse.json({ investments });
}
