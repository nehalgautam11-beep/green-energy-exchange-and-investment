import { NextResponse } from "next/server";
import { createAdminCookieHeader, getAdminPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { password } = (await request.json()) as { password?: string };
    if (!password) {
      return NextResponse.json({ error: "Password required" }, { status: 400 });
    }

    if (password !== getAdminPassword()) {
      return NextResponse.json({ error: "Invalid admin password" }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.headers.set("Set-Cookie", createAdminCookieHeader());
    return response;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to unlock admin" }, { status: 500 });
  }
}
