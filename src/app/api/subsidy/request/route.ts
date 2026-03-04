import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureProfile, upsertProfile } from "@/lib/db";

export async function POST() {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await ensureProfile(session.userId, session.email);
    await upsertProfile(session.userId, {
      role: "producer",
      subsidy_status: "requested",
    });
    return NextResponse.json({ ok: true, message: "Subsidy request submitted for admin approval." });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to request subsidy" }, { status: 500 });
  }
}
