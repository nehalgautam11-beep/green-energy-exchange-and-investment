import { NextResponse } from "next/server";
import { createSessionCookieHeader, createSessionToken, verifyPassword } from "@/lib/auth";
import { mongoFindOne } from "@/lib/mongo";

type DbUser = {
  id: string;
  email: string;
  password_hash: string;
};

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as { email?: string; password?: string };
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await mongoFindOne<DbUser>("users", { email: normalizedEmail });

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const token = createSessionToken(user.id, user.email);
    const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
    response.headers.set("Set-Cookie", createSessionCookieHeader(token));
    return response;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Login failed" }, { status: 500 });
  }
}
