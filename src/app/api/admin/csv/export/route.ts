import { NextRequest, NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { listTradesForAdmin, listUsersForAdmin } from "@/lib/db";
import { mongoFind } from "@/lib/mongo";
import { toCsv } from "@/lib/csv";

const allowed = new Set(["energy_listings", "trades", "profiles", "users"]);

export async function GET(request: NextRequest) {
  const admin = await isAdminUnlocked();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  const dataset = request.nextUrl.searchParams.get("dataset") ?? "energy_listings";
  if (!allowed.has(dataset)) {
    return NextResponse.json({ error: "Invalid dataset" }, { status: 400 });
  }

  let rows: Record<string, unknown>[] = [];

  if (dataset === "users") rows = await listUsersForAdmin(5000);
  if (dataset === "trades") rows = await listTradesForAdmin(5000) as unknown as Record<string, unknown>[];
  if (dataset === "profiles") rows = await mongoFind<Record<string, unknown>>("profiles", {}, { projection: { _id: 0 }, limit: 5000 });
  if (dataset === "energy_listings") rows = await mongoFind<Record<string, unknown>>("energy_listings", {}, { projection: { _id: 0 }, limit: 5000 });

  const csv = toCsv(rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename=${dataset}-${new Date().toISOString().slice(0, 10)}.csv`,
    },
  });
}
