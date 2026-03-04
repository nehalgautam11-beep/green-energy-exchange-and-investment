import { NextResponse } from "next/server";
import { createSessionCookieHeader, createSessionToken, verifyPassword } from "@/lib/auth";
import { mongoFindOne, mongoUpdateOne } from "@/lib/mongo";

type DbUser = {
  id: string;
  email: string;
  password_hash: string;
};

export async function POST(request: Request) {
  try {
    const { email, password, mobile, whatsapp, upi_id, location, workspace_field } = (await request.json()) as {
      email?: string;
      password?: string;
      mobile?: string;
      whatsapp?: string;
      upi_id?: string;
      location?: string;
      workspace_field?: string;
    };
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await mongoFindOne<DbUser>("users", { email: normalizedEmail });

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const safeField = workspace_field && ["hospital", "school", "factory", "retail", "residential", "other"].includes(workspace_field)
      ? workspace_field
      : undefined;
    await mongoUpdateOne(
      "users",
      { id: user.id },
      {
        $set: {
          updated_at: new Date().toISOString(),
          ...(mobile ? { mobile: mobile.trim() } : {}),
          ...(whatsapp ? { whatsapp: whatsapp.trim() } : {}),
          ...(upi_id ? { upi_id: upi_id.trim() } : {}),
          ...(location ? { location: location.trim() } : {}),
          ...(safeField ? { workspace_field: safeField } : {}),
        },
      }
    );

    await mongoUpdateOne(
      "profiles",
      { id: user.id },
      {
        $set: {
          id: user.id,
          email: user.email,
          updated_at: new Date().toISOString(),
          ...(mobile ? { mobile: mobile.trim() } : {}),
          ...(whatsapp ? { whatsapp: whatsapp.trim() } : {}),
          ...(upi_id ? { upi_id: upi_id.trim() } : {}),
          ...(location ? { location: location.trim() } : {}),
          ...(safeField ? { workspace_field: safeField } : {}),
        },
        $setOnInsert: { created_at: new Date().toISOString() },
      },
      { upsert: true }
    );

    const token = createSessionToken(user.id, user.email);
    const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
    response.headers.set("Set-Cookie", createSessionCookieHeader(token));
    return response;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Login failed" }, { status: 500 });
  }
}
