import { NextResponse } from "next/server";
import { investProjects } from "@/lib/invest-market";
import { buildSyntheticMarket, forecastArimaLike } from "@/lib/forecast";

export async function GET() {
  const data = investProjects.map((p, idx) => {
    const history = buildSyntheticMarket(p.unitPrice, 1337 + idx * 17);
    const forecast = forecastArimaLike(history, 8);
    const latest = history[history.length - 1]?.v ?? p.unitPrice;
    return {
      id: p.id,
      name: p.name,
      type: p.type,
      current_price: latest,
      history,
      forecast,
    };
  });

  return NextResponse.json({ projects: data, model: "synthetic + ARIMA forecast" });
}
