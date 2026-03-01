export type UserRole = "producer" | "consumer" | "investor" | "admin";

export type EnergyType = "solar" | "biogas" | "wind";

export type ListingStatus = "active" | "sold" | "cancelled" | "pending";

export interface User {
  id: string;
  wallet_address: string | null;
  role: UserRole;
  compliance_score: number;
  kwh_balance: number;
  rupees: number;
  carbon_credits: number;
  email?: string;
}

export interface EnergyListing {
  id: string;
  producer_id: string;
  type: EnergyType;
  kwh: number;
  price: number;
  lat: number;
  lng: number;
  carbon_credits: number;
  status: ListingStatus;
  created_at?: string;
  producer?: { id: string; wallet_address?: string };
}

export interface Trade {
  id: string;
  listing_id: string;
  buyer_id: string;
  kwh: number;
  price: number;
  tx_hash: string | null;
  subsidy_eligible: boolean;
  created_at?: string;
  listing?: EnergyListing;
}

export interface Subscription {
  id: string;
  consumer_id: string;
  kwh_per_day: number;
  price: number;
  status: "active" | "paused" | "cancelled";
}

export interface Investment {
  id: string;
  investor_id: string;
  project_id: string;
  amount: number;
  roi: number;
}

export interface PlatformStats {
  total_trades: number;
  subsidies_unlocked: number;
  co2_saved: number;
  compliance_rate: number;
}
