"use client";

import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { ChatbotModal } from "@/components/chat/ChatbotModal";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-transparent">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-yellow-200/45 blur-3xl" />
        <div className="absolute right-10 top-20 h-60 w-60 rounded-full bg-emerald-200/45 blur-3xl" />
      </div>
      <Sidebar />
      <div className="relative pl-72">
        <Topbar />
        <main className="min-h-[calc(100vh-3.5rem)] p-6">{children}</main>
      </div>
      <ChatbotModal />
    </div>
  );
}
