import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSessionCookieHeader, createSessionToken, hashPassword } from "@/lib/auth";
import { mongoFindOne, mongoInsertOne, mongoUpdateOne } from "@/lib/mongo";

export async function POST(request: Request) {
  try {
    const { email, password, mobile, whatsapp, upi_id, location, workspace_field, role } = (await request.json()) as {
      email?: string;
      password?: string;
      mobile?: string;
      whatsapp?: string;
      upi_id?: string;
      location?: string;
      workspace_field?: string;
      role?: "producer" | "consumer" | "investor";
    };

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const safeRole = role && ["producer", "consumer", "investor"].includes(role) ? role : "consumer";
    const safeField = workspace_field && ["hospital", "school", "factory", "retail", "residential", "other"].includes(workspace_field)
      ? workspace_field
      : "other";
    const existing = await mongoFindOne<{ id: string }>("users", { email: normalizedEmail });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const userId = randomUUID();
    const now = new Date().toISOString();

    await mongoInsertOne("users", {
      id: userId,
      email: normalizedEmail,
      password_hash: hashPassword(password),
      role: safeRole,
      mobile: mobile?.trim() || null,
      whatsapp: whatsapp?.trim() || null,
      upi_id: upi_id?.trim() || null,
      location: location?.trim() || null,
      workspace_field: safeField,
      created_at: now,
      updated_at: now,
    });

    await mongoUpdateOne(
      "profiles",
      { id: userId },
      {
        $set: {
          id: userId,
          wallet_address: null,
          role: safeRole,
          compliance_score: 100,
          kwh_balance: 0,
          rupees: 0,
          carbon_credits: 0,
          mobile: mobile?.trim() || null,
          whatsapp: whatsapp?.trim() || null,
          upi_id: upi_id?.trim() || null,
          location: location?.trim() || null,
          workspace_field: safeField,
          subsidy_status: "none",
          subsidy_amount: 0,
          account_status: "active",
          email: normalizedEmail,
          updated_at: now,
        },
        $setOnInsert: {
          created_at: now,
        },
      },
      { upsert: true }
    );

    const token = createSessionToken(userId, normalizedEmail);
    const response = NextResponse.json({ ok: true, user: { id: userId, email: normalizedEmail } });
    response.headers.set("Set-Cookie", createSessionCookieHeader(token));
    return response;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Signup failed" }, { status: 500 });
  }
}
