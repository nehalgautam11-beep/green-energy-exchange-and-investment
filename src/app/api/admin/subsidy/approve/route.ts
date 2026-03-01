import { NextResponse } from "next/server";
import { getSessionUser, isAdminUnlocked } from "@/lib/auth";
import { addSubsidyApproval, incrementPlatformStats } from "@/lib/db";

export async function POST(request: Request) {
  const unlocked = await isAdminUnlocked();
  const session = await getSessionUser();
  if (!unlocked || !session) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  try {
    const { amount = 5000000, note = "MNRE batch approval" } = (await request.json()) as { amount?: number; note?: string };
    await addSubsidyApproval({
      approved_by: session.userId,
      amount: Number(amount),
      note,
    });

    await incrementPlatformStats({ subsidiesUnlocked: Number(amount) });
    return NextResponse.json({ ok: true, message: "Subsidy approved and recorded." });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Approval failed" }, { status: 500 });
  }
}
