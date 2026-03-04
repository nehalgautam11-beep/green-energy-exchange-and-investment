import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { mongoFind } from "@/lib/mongo";

export async function GET() {
  const unlocked = await isAdminUnlocked();
  if (!unlocked) return NextResponse.json({ alerts: [] }, { status: 401 });

  const alerts = await mongoFind<Record<string, unknown>>(
    "fraud_alerts",
    {},
    {
      projection: {
        _id: 1,
        id: 1,
        user_id: 1,
        email: 1,
        category: 1,
        severity: 1,
        reason: 1,
        status: 1,
        note: 1,
        created_at: 1,
        updated_at: 1,
      },
      sort: { created_at: -1 },
      limit: 500,
    }
  );

  const normalized = alerts.map((a) => {
    const rawId = (a.id as string | undefined) ?? "";
    const oid = (a._id as { $oid?: string } | undefined)?.$oid;
    const legacyId = `legacy::${String(a.created_at ?? "")}::${String(a.email ?? "")}::${String(a.reason ?? "")}`;
    return {
      ...a,
      id: rawId || oid || legacyId,
    };
  }).filter((a) => a.id);

  return NextResponse.json({ alerts: normalized });
}
