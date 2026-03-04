import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ user: null });
  const profile = await getProfile(session.userId);

  return NextResponse.json({
    user: {
      id: session.userId,
      email: session.email,
      mobile: profile?.mobile ?? null,
      whatsapp: profile?.whatsapp ?? null,
      upi_id: profile?.upi_id ?? null,
      location: profile?.location ?? null,
      workspace_field: profile?.workspace_field ?? "other",
      subsidy_status: profile?.subsidy_status ?? "none",
      subsidy_amount: Number(profile?.subsidy_amount ?? 0),
      account_status: profile?.account_status ?? "active",
    },
  });
}
