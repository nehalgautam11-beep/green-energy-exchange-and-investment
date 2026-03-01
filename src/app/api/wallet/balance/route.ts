import { NextResponse } from "next/server";
import { ensureProfile, getProfile } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({
        kwh_balance: 0,
        rupees: 0,
        carbon_credits: 0,
      });
    }

    await ensureProfile(session.userId, session.email);
    const profile = await getProfile(session.userId);

    return NextResponse.json({
      kwh_balance: Number(profile?.kwh_balance ?? 0),
      rupees: Number(profile?.rupees ?? 0),
      carbon_credits: Number(profile?.carbon_credits ?? 0),
    });
  } catch {
    return NextResponse.json({
      kwh_balance: 0,
      rupees: 0,
      carbon_credits: 0,
    });
  }
}
