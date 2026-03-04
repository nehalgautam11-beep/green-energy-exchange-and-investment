import type { WorkspaceField } from "@/lib/types";

type DemandPoint = {
  hour: number;
  demandIndex: number;
};

const DEMAND_DATASET: DemandPoint[] = [
  { hour: 0, demandIndex: 0.76 },
  { hour: 1, demandIndex: 0.72 },
  { hour: 2, demandIndex: 0.68 },
  { hour: 3, demandIndex: 0.66 },
  { hour: 4, demandIndex: 0.69 },
  { hour: 5, demandIndex: 0.78 },
  { hour: 6, demandIndex: 0.92 },
  { hour: 7, demandIndex: 1.04 },
  { hour: 8, demandIndex: 1.12 },
  { hour: 9, demandIndex: 1.19 },
  { hour: 10, demandIndex: 1.1 },
  { hour: 11, demandIndex: 1.03 },
  { hour: 12, demandIndex: 0.98 },
  { hour: 13, demandIndex: 1.01 },
  { hour: 14, demandIndex: 1.08 },
  { hour: 15, demandIndex: 1.14 },
  { hour: 16, demandIndex: 1.23 },
  { hour: 17, demandIndex: 1.34 },
  { hour: 18, demandIndex: 1.42 },
  { hour: 19, demandIndex: 1.37 },
  { hour: 20, demandIndex: 1.28 },
  { hour: 21, demandIndex: 1.16 },
  { hour: 22, demandIndex: 1.04 },
  { hour: 23, demandIndex: 0.89 },
];

export function getDemandIndex(now = new Date()) {
  const point = DEMAND_DATASET[now.getHours()] ?? { demandIndex: 1 };
  return point.demandIndex;
}

export function getFieldPriorityMultiplier(field?: WorkspaceField | null) {
  if (field === "hospital") return 0.88;
  if (field === "school") return 0.92;
  if (field === "factory") return 1.08;
  return 1;
}

export function getFieldPriorityLabel(field?: WorkspaceField | null) {
  if (field === "hospital") return "critical-priority";
  if (field === "school") return "green-incentive";
  if (field === "factory") return "industrial-constraint";
  return "standard";
}

