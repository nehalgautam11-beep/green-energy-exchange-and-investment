import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listInvestmentsByInvestor } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ investments: [] });

  const investments = await listInvestmentsByInvestor(session.userId, 200);
  return NextResponse.json({ investments });
}
