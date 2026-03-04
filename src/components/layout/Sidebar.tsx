"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/stores/useAppStore";
import type { UserRole } from "@/lib/types";

const roleNav: Record<UserRole, { href: string; label: string; icon: string }[]> = {
  producer: [
    { href: "/producer", label: "Dashboard", icon: "📊" },
    { href: "/producer/list", label: "New Listing", icon: "➕" },
    { href: "/producer/map", label: "Buyers Map", icon: "🗺️" },
    { href: "/wallet", label: "Wallet & Carbon", icon: "💰" },
  ],
  consumer: [
    { href: "/consumer", label: "Dashboard", icon: "📊" },
    { href: "/consumer/search", label: "Search Energy", icon: "⚡" },
    { href: "/consumer/subscriptions", label: "Subscriptions", icon: "📦" },
    { href: "/consumer/orders", label: "Orders & Tracking", icon: "🧾" },
    { href: "/wallet", label: "Wallet", icon: "💰" },
  ],
  investor: [
    { href: "/investor", label: "Dashboard", icon: "📊" },
    { href: "/investor/projects", label: "Projects", icon: "🏗️" },
    { href: "/investor/analytics", label: "ROI Analytics", icon: "📈" },
    { href: "/investor/nfts", label: "NFT Certificates", icon: "🎫" },
    { href: "/wallet", label: "Wallet", icon: "💰" },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: "📊" },
    { href: "/admin/compliance", label: "Compliance", icon: "✅" },
    { href: "/admin/fraud", label: "Fraud Alerts", icon: "🚨" },
    { href: "/admin/subsidy", label: "Subsidy & MNRE", icon: "💰" },
    { href: "/admin/analytics", label: "Analytics", icon: "📈" },
  ],
};

export function Sidebar() {
  const pathname = usePathname();
  const role = useAppStore((s) => s.role);
  const setRole = useAppStore((s) => s.setRole);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const routeRole: UserRole | null =
    pathname.startsWith("/admin") ? "admin" :
      pathname.startsWith("/producer") ? "producer" :
        pathname.startsWith("/consumer") ? "consumer" :
          pathname.startsWith("/investor") ? "investor" :
            null;

  useEffect(() => {
    fetch("/api/admin/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAdminUnlocked(Boolean(d?.unlocked)))
      .catch(() => setAdminUnlocked(false));
  }, [pathname]);

  useEffect(() => {
    if (role === "admin" && !adminUnlocked) setRole("consumer");
  }, [role, adminUnlocked, setRole]);

  const effectiveRole = routeRole ?? role;
  const nav = effectiveRole === "admin" && !adminUnlocked ? roleNav.consumer : (roleNav[effectiveRole] ?? roleNav.consumer);
  const matched = nav
    .filter((item) => pathname === item.href || pathname.startsWith(item.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-72 border-r border-amber-200 bg-white">
      <div className="flex h-full flex-col p-4">
        <Link href="/" className="mb-6 rounded-xl border border-amber-200 bg-gradient-to-r from-emerald-600 to-emerald-500 px-3 py-3 text-white shadow">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Green Energy Exchange logo"
              width={42}
              height={42}
              className="rounded-md border border-emerald-300 bg-white object-contain p-1"
              priority
            />
            <div>
              <p className="text-xs uppercase tracking-wide text-emerald-100">Green Energy Exchange</p>
              <p className="text-lg font-bold">Operations Console</p>
            </div>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map((item) => {
            const active = matched === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <motion.span
                  className={`flex min-h-[48px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-emerald-600 text-white"
                      : "text-slate-700 hover:bg-amber-50"
                  }`}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </motion.span>
              </Link>
            );
          })}
        </nav>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-slate-700">
          <p className="font-semibold">Platform Status</p>
          <p className="mt-1">Realtime matching enabled</p>
          <p>Chain: Polygon Amoy</p>
        </div>
      </div>
    </aside>
  );
}
