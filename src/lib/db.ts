import { randomUUID } from "node:crypto";
import { mongoFind, mongoFindOne, mongoInsertOne, mongoUpdateOne } from "@/lib/mongo";
import type { EnergyListing, EnergyType, PlatformStats, TradeStatus, WorkspaceField } from "@/lib/types";

export type DbProfile = {
  id: string;
  wallet_address: string | null;
  role: "producer" | "consumer" | "investor" | "admin";
  compliance_score: number;
  kwh_balance: number;
  rupees: number;
  carbon_credits: number;
  mobile?: string | null;
  whatsapp?: string | null;
  upi_id?: string | null;
  location?: string | null;
  workspace_field?: WorkspaceField;
  subsidy_status?: "none" | "requested" | "approved" | "rejected";
  subsidy_amount?: number;
  account_status?: "active" | "suspended";
  email?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type DbTrade = {
  id: string;
  listing_id: string;
  producer_id: string;
  buyer_id: string;
  kwh: number;
  price: number;
  tx_hash: string | null;
  subsidy_eligible: boolean;
  status: TradeStatus;
  completed_at: string | null;
  completed_by: string | null;
  settlement_ref: string | null;
  payment_mode?: "wallet" | "self";
  wallet_paid?: number;
  cancelled_at?: string | null;
  deleted_by_buyer?: boolean;
  created_at: string;
  buyer_wallet_address?: string | null;
};

export type DbSubscription = {
  id: string;
  consumer_id: string;
  listing_id?: string | null;
  kwh_per_day: number;
  term_days?: number;
  price: number;
  total_amount?: number;
  status: "active" | "paused" | "cancelled";
  created_at: string;
};

export type DbInvestment = {
  id: string;
  investor_id: string;
  project_id: string;
  amount: number;
  roi: number;
  gateway_ref: string;
  payment_method: string;
  side?: "buy" | "sell";
  units?: number;
  created_at: string;
};

const DEFAULT_STATS: PlatformStats = {
  total_trades: 124000,
  subsidies_unlocked: 420000000,
  co2_saved: 8200000,
  compliance_rate: 98.7,
};

export async function ensureProfile(userId: string, email?: string) {
  const now = new Date().toISOString();
  await mongoUpdateOne(
    "profiles",
    { id: userId },
    {
      $set: {
        updated_at: now,
        ...(email ? { email } : {}),
      },
      $setOnInsert: {
        id: userId,
        wallet_address: null,
        role: "consumer",
        compliance_score: 100,
        kwh_balance: 0,
        rupees: 0,
        carbon_credits: 0,
        mobile: null,
        whatsapp: null,
        upi_id: null,
        location: null,
        workspace_field: "other",
        subsidy_status: "none",
        subsidy_amount: 0,
        account_status: "active",
        created_at: now,
      },
    },
    { upsert: true }
  );
}

export async function getProfile(userId: string) {
  return mongoFindOne<DbProfile>("profiles", { id: userId });
}

export async function upsertProfile(userId: string, patch: Partial<DbProfile> & Record<string, unknown>) {
  const now = new Date().toISOString();
  await mongoUpdateOne(
    "profiles",
    { id: userId },
    {
      $set: {
        ...patch,
        id: userId,
        updated_at: now,
      },
      $setOnInsert: {
        created_at: now,
      },
    },
    { upsert: true }
  );
}

export async function createEnergyListing(input: {
  producer_id: string;
  type: EnergyType;
  kwh: number;
  price: number;
  lat: number;
  lng: number;
  carbon_credits: number;
  status?: "active" | "sold" | "cancelled" | "pending";
  evidence_image?: string | null;
}) {
  const doc: EnergyListing & { evidence_image?: string | null } = {
    id: randomUUID(),
    producer_id: input.producer_id,
    type: input.type,
    kwh: input.kwh,
    price: input.price,
    lat: input.lat,
    lng: input.lng,
    carbon_credits: input.carbon_credits,
    status: input.status ?? "active",
    created_at: new Date().toISOString(),
    evidence_image: input.evidence_image ?? null,
  };

  await mongoInsertOne("energy_listings", doc as unknown as Record<string, unknown>);
  return doc;
}

export async function findActiveListings(params: { type?: string | null; minKwh?: number | null } = {}) {
  const filter: Record<string, unknown> = { status: "active" };
  if (params.type) filter.type = params.type;
  if (params.minKwh != null && Number.isFinite(params.minKwh)) {
    filter.kwh = { $gte: params.minKwh };
  }

  return mongoFind<EnergyListing>("energy_listings", filter, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit: 500,
  });
}

export async function findListingById(id: string) {
  return mongoFindOne<EnergyListing>("energy_listings", { id }, { _id: 0 });
}

export async function listListingsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return mongoFind<EnergyListing>("energy_listings", { id: { $in: ids } }, {
    projection: { _id: 0 },
    limit: ids.length,
  });
}

export async function listListingsByProducer(producerId: string, limit = 500) {
  return mongoFind<EnergyListing>("energy_listings", { producer_id: producerId }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function updateListingById(id: string, patch: Record<string, unknown>) {
  return mongoUpdateOne("energy_listings", { id }, { $set: patch });
}

export async function createTrade(input: Omit<DbTrade, "id" | "created_at">) {
  const trade: DbTrade = {
    id: randomUUID(),
    ...input,
    created_at: new Date().toISOString(),
  };

  await mongoInsertOne("trades", trade);
  return trade;
}

export async function findTradesByProducer(producerId: string, statuses?: TradeStatus[], limit = 200) {
  const filter: Record<string, unknown> = { producer_id: producerId };
  if (statuses && statuses.length > 0) {
    filter.status = { $in: statuses };
  }
  return mongoFind<DbTrade>("trades", filter, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function findTradeById(tradeId: string) {
  return mongoFindOne<DbTrade>("trades", { id: tradeId }, { _id: 0 });
}

export async function markTradeCompleted(tradeId: string, completedBy: string, settlementRef?: string | null) {
  const completedAt = new Date().toISOString();
  await mongoUpdateOne(
    "trades",
    { id: tradeId, status: "pending" },
    {
      $set: {
        status: "completed",
        completed_at: completedAt,
        completed_by: completedBy,
        settlement_ref: settlementRef ?? `settle_${tradeId.slice(0, 8)}`,
      },
    }
  );
}

export async function updateTradeById(tradeId: string, patch: Record<string, unknown>) {
  await mongoUpdateOne("trades", { id: tradeId }, { $set: patch });
}

export async function listProfilesByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return mongoFind<DbProfile>("profiles", { id: { $in: ids } }, {
    projection: { _id: 0 },
    limit: ids.length,
  });
}

export async function getRecentListings(limit = 10) {
  return mongoFind<EnergyListing>("energy_listings", { status: "active" }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function getPlatformStats() {
  const stats = await mongoFindOne<PlatformStats>("platform_stats", { id: "singleton" }, { _id: 0 });
  if (stats) return stats;

  const seeded = {
    id: "singleton",
    ...DEFAULT_STATS,
    updated_at: new Date().toISOString(),
  };
  await mongoInsertOne("platform_stats", seeded);
  return DEFAULT_STATS;
}

export async function incrementPlatformStats(delta: {
  totalTrades?: number;
  subsidiesUnlocked?: number;
  co2Saved?: number;
}) {
  const inc: Record<string, number> = {};
  if (delta.totalTrades) inc.total_trades = delta.totalTrades;
  if (delta.subsidiesUnlocked) inc.subsidies_unlocked = delta.subsidiesUnlocked;
  if (delta.co2Saved) inc.co2_saved = delta.co2Saved;

  if (Object.keys(inc).length === 0) {
    await mongoUpdateOne(
      "platform_stats",
      { id: "singleton" },
      {
        $set: { updated_at: new Date().toISOString() },
        $setOnInsert: { id: "singleton", ...DEFAULT_STATS },
      },
      { upsert: true }
    );
    return;
  }

  await mongoUpdateOne(
    "platform_stats",
    { id: "singleton" },
    {
      $inc: inc,
      $set: { updated_at: new Date().toISOString() },
      $setOnInsert: { id: "singleton", compliance_rate: DEFAULT_STATS.compliance_rate },
    },
    { upsert: true }
  );
}

export async function listUsersForAdmin(limit = 500) {
  return mongoFind<Record<string, unknown>>("users", {}, {
    projection: { _id: 0, password_hash: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function listTradesForAdmin(limit = 1000) {
  return mongoFind<DbTrade>("trades", {}, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function listTradesByBuyer(buyerId: string, limit = 100) {
  return mongoFind<DbTrade>("trades", { buyer_id: buyerId, deleted_by_buyer: { $ne: true } }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function createSubscription(input: Omit<DbSubscription, "id" | "created_at">) {
  const doc: DbSubscription = {
    id: randomUUID(),
    ...input,
    created_at: new Date().toISOString(),
  };
  await mongoInsertOne("subscriptions", doc);
  return doc;
}

export async function listSubscriptionsByConsumer(consumerId: string, limit = 50) {
  return mongoFind<DbSubscription>("subscriptions", { consumer_id: consumerId }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function listSubscriptionsByListingIds(listingIds: string[], limit = 500) {
  if (listingIds.length === 0) return [];
  return mongoFind<DbSubscription>("subscriptions", { listing_id: { $in: listingIds } }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function createInvestment(input: Omit<DbInvestment, "id" | "created_at">) {
  const doc: DbInvestment = {
    id: randomUUID(),
    ...input,
    created_at: new Date().toISOString(),
  };
  await mongoInsertOne("investments", doc);
  return doc;
}

export async function listInvestmentsByInvestor(investorId: string, limit = 100) {
  return mongoFind<DbInvestment>("investments", { investor_id: investorId }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function addSubsidyApproval(record: {
  approved_by: string;
  amount: number;
  note: string;
}) {
  await mongoInsertOne("subsidy_approvals", {
    id: randomUUID(),
    ...record,
    created_at: new Date().toISOString(),
  });
}

export async function updateFraudAlert(input: { id: string; status: string; note?: string }) {
  await mongoUpdateOne(
    "fraud_alerts",
    { id: input.id },
    {
      $set: {
        id: input.id,
        status: input.status,
        note: input.note ?? null,
        updated_at: new Date().toISOString(),
      },
      $setOnInsert: {
        created_at: new Date().toISOString(),
      },
    },
    { upsert: true }
  );
}

export async function createFraudAlert(input: {
  user_id: string;
  email?: string | null;
  category: string;
  severity: "low" | "medium" | "high";
  reason: string;
  context?: Record<string, unknown>;
}) {
  await mongoInsertOne("fraud_alerts", {
    id: randomUUID(),
    user_id: input.user_id,
    email: input.email ?? null,
    category: input.category,
    severity: input.severity,
    reason: input.reason,
    context: input.context ?? {},
    status: "UNDER_REVIEW",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
}

export async function listFraudAlerts(limit = 500) {
  return mongoFind<Record<string, unknown>>("fraud_alerts", {}, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}

export async function addWalletLedger(input: {
  user_id: string;
  type: "credit" | "debit";
  amount: number;
  category: string;
  ref_id?: string;
  note?: string;
}) {
  await mongoInsertOne("wallet_ledger", {
    id: randomUUID(),
    user_id: input.user_id,
    type: input.type,
    amount: Number(input.amount),
    category: input.category,
    ref_id: input.ref_id ?? null,
    note: input.note ?? null,
    created_at: new Date().toISOString(),
  });
}

export async function listWalletLedger(userId: string, limit = 200) {
  return mongoFind<Record<string, unknown>>("wallet_ledger", { user_id: userId }, {
    projection: { _id: 0 },
    sort: { created_at: -1 },
    limit,
  });
}
