import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { mongoUpdateOne } from "@/lib/mongo";

const allowed = new Set(["energy_listings", "trades", "profiles", "users"]);

function toNumber(value: string | undefined, fallback = 0) {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export async function POST(request: Request) {
  const admin = await isAdminUnlocked();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 401 });

  try {
    const { dataset, csv } = (await request.json()) as { dataset?: string; csv?: string };
    if (!dataset || !allowed.has(dataset)) {
      return NextResponse.json({ error: "Invalid dataset" }, { status: 400 });
    }
    if (!csv?.trim()) {
      return NextResponse.json({ error: "CSV payload is required" }, { status: 400 });
    }

    const rows = parseCsv(csv);
    let processed = 0;

    for (const row of rows) {
      const now = new Date().toISOString();
      if (dataset === "profiles") {
        const id = row.id || randomUUID();
        await mongoUpdateOne(
          "profiles",
          { id },
          {
            $set: {
              id,
              wallet_address: row.wallet_address || null,
              role: row.role || "consumer",
              compliance_score: toNumber(row.compliance_score, 100),
              kwh_balance: toNumber(row.kwh_balance, 0),
              rupees: toNumber(row.rupees, 0),
              carbon_credits: toNumber(row.carbon_credits, 0),
              updated_at: now,
            },
            $setOnInsert: { created_at: row.created_at || now },
          },
          { upsert: true }
        );
        processed += 1;
        continue;
      }

      if (dataset === "energy_listings") {
        const id = row.id || randomUUID();
        await mongoUpdateOne(
          "energy_listings",
          { id },
          {
            $set: {
              id,
              producer_id: row.producer_id,
              type: row.type || "solar",
              kwh: toNumber(row.kwh, 0),
              price: toNumber(row.price, 0),
              lat: toNumber(row.lat, 22.7),
              lng: toNumber(row.lng, 75.8),
              carbon_credits: toNumber(row.carbon_credits, 0),
              status: row.status || "active",
              created_at: row.created_at || now,
            },
          },
          { upsert: true }
        );
        processed += 1;
        continue;
      }

      if (dataset === "trades") {
        const id = row.id || randomUUID();
        await mongoUpdateOne(
          "trades",
          { id },
          {
            $set: {
              id,
              listing_id: row.listing_id,
              buyer_id: row.buyer_id,
              kwh: toNumber(row.kwh, 0),
              price: toNumber(row.price, 0),
              tx_hash: row.tx_hash || null,
              subsidy_eligible: row.subsidy_eligible === "true",
              created_at: row.created_at || now,
            },
          },
          { upsert: true }
        );
        processed += 1;
        continue;
      }

      if (dataset === "users") {
        if (!row.email || !row.password_hash) continue;
        const id = row.id || randomUUID();
        await mongoUpdateOne(
          "users",
          { email: row.email.toLowerCase() },
          {
            $set: {
              id,
              email: row.email.toLowerCase(),
              password_hash: row.password_hash,
              role: row.role || "consumer",
              updated_at: now,
            },
            $setOnInsert: { created_at: row.created_at || now },
          },
          { upsert: true }
        );
        processed += 1;
      }
    }

    return NextResponse.json({ ok: true, processed });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Import failed" }, { status: 500 });
  }
}
