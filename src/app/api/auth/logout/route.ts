import { NextResponse } from "next/server";
import { clearAdminCookieHeader, clearSessionCookieHeader } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.headers.append("Set-Cookie", clearSessionCookieHeader());
  response.headers.append("Set-Cookie", clearAdminCookieHeader());
  return response;
}
