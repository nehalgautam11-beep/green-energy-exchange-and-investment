import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";

export async function GET() {
  const unlocked = await isAdminUnlocked();
  return NextResponse.json({ unlocked });
}
