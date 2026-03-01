import { create } from "zustand";
import type { EnergyListing } from "@/lib/types";

interface EnergyState {
  listings: EnergyListing[];
  setListings: (listings: EnergyListing[]) => void;
  selectedListing: EnergyListing | null;
  setSelectedListing: (l: EnergyListing | null) => void;
}

export const useEnergyStore = create<EnergyState>((set) => ({
  listings: [],
  setListings: (listings) => set({ listings }),
  selectedListing: null,
  setSelectedListing: (selectedListing) => set({ selectedListing }),
}));
