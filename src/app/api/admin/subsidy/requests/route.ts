import { NextResponse } from "next/server";
import { isAdminUnlocked } from "@/lib/auth";
import { mongoFind } from "@/lib/mongo";

type SubsidyProfile = {
  id: string;
  email?: string | null;
  role?: string;
  mobile?: string | null;
  whatsapp?: string | null;
  upi_id?: string | null;
  location?: string | null;
  workspace_field?: string | null;
  subsidy_status?: string | null;
  subsidy_amount?: number | null;
  account_status?: string | null;
  created_at?: string;
  updated_at?: string;
};

export async function GET() {
  const unlocked = await isAdminUnlocked();
  if (!unlocked) return NextResponse.json({ requests: [] }, { status: 401 });

  const profiles = await mongoFind<SubsidyProfile>(
    "profiles",
    { subsidy_status: { $in: ["requested", "approved", "rejected"] } },
    {
      projection: {
        _id: 0,
        id: 1,
        email: 1,
        role: 1,
        mobile: 1,
        whatsapp: 1,
        upi_id: 1,
        location: 1,
        workspace_field: 1,
        subsidy_status: 1,
        subsidy_amount: 1,
        account_status: 1,
        created_at: 1,
        updated_at: 1,
      },
      sort: { updated_at: -1 },
      limit: 2000,
    }
  );

  const ids = profiles.map((p) => p.id);
  const users = await mongoFind<{ id: string; email?: string | null; role?: string }>(
    "users",
    { id: { $in: ids } },
    { projection: { _id: 0, id: 1, email: 1, role: 1 }, limit: ids.length || 1 }
  );
  const userById = new Map(users.map((u) => [u.id, u]));

  return NextResponse.json({
    requests: profiles.map((p) => {
      const user = userById.get(p.id);
      return {
        ...p,
        email: p.email ?? user?.email ?? null,
        role: p.role ?? user?.role ?? "producer",
      };
    }),
  });
}
