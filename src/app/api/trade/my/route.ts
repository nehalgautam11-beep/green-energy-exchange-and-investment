import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listTradesByBuyer } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ orders: [] });

  const orders = await listTradesByBuyer(session.userId, 200);
  return NextResponse.json({ orders });
}
