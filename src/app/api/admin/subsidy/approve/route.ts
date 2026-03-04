import { NextResponse } from "next/server";
import { getSessionUser, isAdminUnlocked } from "@/lib/auth";
import { addSubsidyApproval, incrementPlatformStats, upsertProfile } from "@/lib/db";
import { mongoFindOne } from "@/lib/mongo";

export async function POST(request: Request) {
  const unlocked = await isAdminUnlocked();
  const session = await getSessionUser();
  if (!unlocked || !session) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  try {
    const { amount = 5000000, note = "MNRE batch approval", user_id, email } = (await request.json()) as {
      amount?: number;
      note?: string;
      user_id?: string;
      email?: string;
    };
    await addSubsidyApproval({
      approved_by: session.userId,
      amount: Number(amount),
      note,
    });

    let targetUserId = user_id;
    if (!targetUserId && email) {
      const user = await mongoFindOne<{ id: string }>("users", { email: email.trim().toLowerCase() }, { _id: 0, id: 1 });
      targetUserId = user?.id;
    }

    if (targetUserId) {
      await upsertProfile(targetUserId, {
        subsidy_status: "approved",
        subsidy_amount: Number(amount),
      });
    }

    await incrementPlatformStats({ subsidiesUnlocked: Number(amount) });
    return NextResponse.json({ ok: true, message: "Subsidy approved and recorded.", target_user_id: targetUserId ?? null });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Approval failed" }, { status: 500 });
  }
}
