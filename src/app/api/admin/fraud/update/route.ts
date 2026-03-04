import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { updateFraudAlert, upsertProfile } from "@/lib/db";
import { mongoFindOne, mongoUpdateOne } from "@/lib/mongo";

export async function POST(request: Request) {
  const unlocked = await isAdminUnlocked();
  if (!unlocked) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  try {
    const { id, status, note, created_at, email, reason } = (await request.json()) as {
      id?: string;
      status?: string;
      note?: string;
      created_at?: string;
      email?: string;
      reason?: string;
    };
    if (!id || !status) return NextResponse.json({ error: "id and status are required" }, { status: 400 });

    let alert = await mongoFindOne<{ user_id?: string }>("fraud_alerts", { id }, { _id: 0, user_id: 1 });
    if (alert) {
      await updateFraudAlert({ id, status, note });
    } else if (id.startsWith("legacy::") || created_at || email || reason) {
      const parsed = id.startsWith("legacy::") ? id.split("::") : [];
      const safeCreatedAt = created_at ?? parsed[1] ?? "";
      const safeEmail = email ?? parsed[2] ?? "";
      const safeReason = reason ?? parsed[3] ?? "";
      alert = await mongoFindOne<{ user_id?: string }>(
        "fraud_alerts",
        { created_at: safeCreatedAt, email: safeEmail, reason: safeReason },
        { _id: 0, user_id: 1 }
      );
      await mongoUpdateOne(
        "fraud_alerts",
        { created_at: safeCreatedAt, email: safeEmail, reason: safeReason },
        { $set: { status, note: note ?? null, updated_at: new Date().toISOString() } }
      );
    } else {
      await mongoUpdateOne(
        "fraud_alerts",
        { _id: { $oid: id } },
        { $set: { status, note: note ?? null, updated_at: new Date().toISOString() } }
      );
    }
    if (alert?.user_id) {
      if (status.toUpperCase() === "SUSPENDED") {
        await upsertProfile(alert.user_id, { account_status: "suspended" });
      }
      if (status.toUpperCase() === "CLEARED") {
        await upsertProfile(alert.user_id, { account_status: "active" });
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to update alert" }, { status: 500 });
  }
}
