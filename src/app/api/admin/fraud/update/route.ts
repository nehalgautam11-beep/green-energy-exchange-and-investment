import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { updateFraudAlert } from "@/lib/db";

export async function POST(request: Request) {
  const unlocked = await isAdminUnlocked();
  if (!unlocked) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  try {
    const { id, status, note } = (await request.json()) as { id?: string; status?: string; note?: string };
    if (!id || !status) return NextResponse.json({ error: "id and status are required" }, { status: 400 });

    await updateFraudAlert({ id, status, note });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to update alert" }, { status: 500 });
  }
}
