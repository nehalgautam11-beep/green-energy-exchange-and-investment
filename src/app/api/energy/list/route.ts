import { NextResponse } from "next/server";
import type { EnergyType } from "@/lib/types";
import { createEnergyListing, ensureProfile, getProfile, upsertProfile } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { type, kwh, price, lat, lng, carbon_credits = 0, evidence_image = null } = body as {
      type: EnergyType;
      kwh: number;
      price: number;
      lat: number;
      lng: number;
      carbon_credits?: number;
      evidence_image?: string | null;
      wallet_address?: string | null;
    };

    if (!type || !kwh || !price || lat == null || lng == null) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!["solar", "biogas", "wind"].includes(type)) {
      return NextResponse.json({ error: "Invalid energy type" }, { status: 400 });
    }

    await ensureProfile(session.userId, session.email);
    const profile = await getProfile(session.userId);
    if (profile?.subsidy_status !== "approved") {
      return NextResponse.json({ error: "Subsidy approval required before creating listings." }, { status: 403 });
    }
    await upsertProfile(session.userId, {
      wallet_address: body.wallet_address ?? null,
      role: "producer",
    });

    const listing = await createEnergyListing({
      producer_id: session.userId,
      type,
      kwh: Number(kwh),
      price: Number(price),
      lat: Number(lat),
      lng: Number(lng),
      carbon_credits: Number(carbon_credits ?? Math.round(Number(kwh) * 0.8)),
      status: "active",
      evidence_image,
    });

    return NextResponse.json(listing);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to create listing" }, { status: 500 });
  }
}
