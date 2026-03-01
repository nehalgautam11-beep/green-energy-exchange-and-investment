"use client";

import { useAppStore } from "@/stores/useAppStore";
import type { UserRole } from "@/lib/types";

const roles: UserRole[] = ["producer", "consumer", "investor", "admin"];

export default function SettingsPage() {
  const { role, setRole } = useAppStore();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Workspace Settings</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-yellow-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Default Role View</h2>
          <p className="mt-1 text-sm text-slate-600">Choose which control panel opens by default for this browser session.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {roles.map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={`min-h-[48px] rounded-lg px-4 font-medium capitalize ${
                  role === r
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-yellow-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Display Profile</h2>
          <p className="mt-1 text-sm text-slate-600">Current design system: Green/Yellow enterprise mode.</p>
          <div className="mt-4 space-y-2 text-sm text-slate-700">
            <div className="rounded-lg border border-slate-200 p-3">Realtime auto-sync enabled</div>
            <div className="rounded-lg border border-slate-200 p-3">AI assistant constraints enabled</div>
            <div className="rounded-lg border border-slate-200 p-3">Admin security gate enabled</div>
          </div>
        </div>
      </div>
    </div>
  );
}
