import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserRole } from "@/lib/types";

interface AppState {
  role: UserRole;
  setRole: (role: UserRole) => void;
  userId: string | null;
  setUserId: (id: string | null) => void;
  walletAddress: string | null;
  setWalletAddress: (addr: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      role: "consumer",
      setRole: (role) => set({ role }),
      userId: null,
      setUserId: (userId) => set({ userId }),
      walletAddress: null,
      setWalletAddress: (walletAddress) => set({ walletAddress }),
    }),
    { name: "green-energy-app" }
  )
);
