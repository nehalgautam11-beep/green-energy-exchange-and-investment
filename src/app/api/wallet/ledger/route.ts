import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listWalletLedger } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ entries: [] });

  const entries = await listWalletLedger(session.userId, 200);
  return NextResponse.json({ entries });
}

