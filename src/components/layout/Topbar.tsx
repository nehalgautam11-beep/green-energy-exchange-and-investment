"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/stores/useAppStore";
import type { UserRole } from "@/lib/types";

const roleLabels: Record<UserRole, string> = {
  producer: "Producer",
  consumer: "Consumer",
  investor: "Investor",
  admin: "Admin",
};

type SessionUser = {
  id: string;
  email: string;
};

export function Topbar() {
  const { role, setRole } = useAppStore();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, []);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-amber-200 bg-white px-6 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Signed In</p>
          <p className="max-w-[280px] truncate text-sm font-medium text-slate-800">{user?.email ?? "Guest user"}</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-emerald-200 bg-white p-1">
          {(["producer", "consumer", "investor", "admin"] as UserRole[]).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`min-h-[44px] min-w-[44px] rounded-md px-3 text-sm font-medium transition-colors md:min-w-0 ${
                role === r
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
              }`}
            >
              {roleLabels[r]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/wallet" className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
          Wallet
        </Link>
        <Link href="/settings" className="rounded-lg border border-amber-200 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50">
          Settings
        </Link>
        <button
          onClick={logout}
          disabled={loggingOut}
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </header>
  );
}
