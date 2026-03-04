import { getDemandIndex } from "@/lib/demand-model";

export const investProjects = [
  { id: "P1", name: "Adani Green Energy", type: "equity", baseRoi: 14.2, unitPrice: 1320 },
  { id: "P2", name: "Tata Power Renewables", type: "equity", baseRoi: 12.8, unitPrice: 940 },
  { id: "P3", name: "NTPC Green", type: "equity", baseRoi: 11.7, unitPrice: 680 },
  { id: "P4", name: "ReNew Energy", type: "equity", baseRoi: 13.4, unitPrice: 1040 },
  { id: "P5", name: "Biogas Cluster Bond", type: "bond", baseRoi: 10.4, unitPrice: 510 },
  { id: "P6", name: "Solar Utility Pool", type: "fund", baseRoi: 9.8, unitPrice: 430 },
  { id: "P7", name: "Wind Infrastructure ETF", type: "fund", baseRoi: 10.9, unitPrice: 760 },
  { id: "P8", name: "Carbon Credit Basket", type: "commodity", baseRoi: 15.1, unitPrice: 1180 },
] as const;

export function getProjectLiveMetrics(projectId: string) {
  const project = investProjects.find((x) => x.id === projectId);
  if (!project) return null;
  const demand = getDemandIndex();
  const minuteWave = Math.sin(Date.now() / 30000 + projectId.length) * 0.018;
  const volatility = 1 + (demand - 1) * 0.22 + minuteWave;
  const unitPrice = Number((project.unitPrice * volatility).toFixed(2));
  const roi = Number((project.baseRoi * volatility).toFixed(2));
  return { ...project, unitPrice, roi };
}
