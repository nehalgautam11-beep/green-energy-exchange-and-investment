import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createInvestment, ensureProfile, listInvestmentsByInvestor } from "@/lib/db";

const projects = [
  { id: "1", name: "Biogas Plant #456", roi: 18.2 },
  { id: "2", name: "Solar Farm #12", roi: 14.5 },
  { id: "3", name: "Wind Farm #7", roi: 16.1 },
] as const;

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

    const project = projects.find((p) => p.id === project_id);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    await ensureProfile(session.userId, session.email);

    const gateway_ref = `GPAY-${randomUUID().slice(0, 8).toUpperCase()}`;
    const investment = await createInvestment({
      investor_id: session.userId,
      project_id,
      amount: Number(amount),
      roi: project.roi,
      gateway_ref,
      payment_method,
    });

    return NextResponse.json({
      ok: true,
      gateway: "GreenPay Secure Checkout",
      gateway_ref,
      investment,
      message: `Payment successful via ${payment_method}. Investment booked in ${project.name}.`,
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
