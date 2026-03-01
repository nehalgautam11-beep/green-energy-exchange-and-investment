import { create } from "zustand";

interface WalletState {
  kwhBalance: number;
  rupees: number;
  carbonCredits: number;
  setBalances: (data: {
    kwhBalance?: number;
    rupees?: number;
    carbonCredits?: number;
  }) => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  kwhBalance: 0,
  rupees: 0,
  carbonCredits: 0,
  setBalances: (data) =>
    set((s) => ({
      kwhBalance: data.kwhBalance ?? s.kwhBalance,
      rupees: data.rupees ?? s.rupees,
      carbonCredits: data.carbonCredits ?? s.carbonCredits,
    })),
}));
