import { NextResponse } from "next/server";
import { getRecentListings } from "@/lib/db";
import type { EnergyListing } from "@/lib/types";

function pickCheapest(listings: EnergyListing[]) {
  if (!listings.length) return null;
  return [...listings].sort((a, b) => (a.price / a.kwh) - (b.price / b.kwh))[0];
}

function byType(listings: EnergyListing[], type: "solar" | "biogas" | "wind") {
  const filtered = listings.filter((x) => x.type === type);
  if (!filtered.length) return null;
  return [...filtered].sort((a, b) => (a.price / a.kwh) - (b.price / b.kwh))[0];
}

export async function POST(request: Request) {
  try {
    const { message } = (await request.json()) as { message: string };
    if (!message?.trim()) return NextResponse.json({ error: "Message required" }, { status: 400 });

    const listings = await getRecentListings(10);
    const q = message.toLowerCase().trim();

    if (q.includes("help") || q === "menu") {
      return NextResponse.json({
        reply: "Commands: cheapest | solar | biogas | wind | subsidy | roi | carbon | wallet | map",
      });
    }

    if (q.includes("cheapest")) {
      const best = pickCheapest(listings);
      if (!best) return NextResponse.json({ reply: "No active listings found." });
      return NextResponse.json({ reply: `Cheapest now: ${best.type} at ₹${(best.price / best.kwh).toFixed(2)}/kWh, ${best.kwh} kWh available.` });
    }
    if (q.includes("biogas")) {
      const best = byType(listings, "biogas");
      return NextResponse.json({ reply: best ? `Best biogas: ₹${(best.price / best.kwh).toFixed(2)}/kWh, ${best.kwh} kWh.` : "No biogas listings now." });
    }
    if (q.includes("solar")) {
      const best = byType(listings, "solar");
      return NextResponse.json({ reply: best ? `Best solar: ₹${(best.price / best.kwh).toFixed(2)}/kWh, ${best.kwh} kWh.` : "No solar listings now." });
    }
    if (q.includes("wind")) {
      const best = byType(listings, "wind");
      return NextResponse.json({ reply: best ? `Best wind: ₹${(best.price / best.kwh).toFixed(2)}/kWh, ${best.kwh} kWh.` : "No wind listings now." });
    }
    if (q.includes("subsidy")) {
      return NextResponse.json({ reply: "Subsidy flow: Producer requests subsidy -> Admin approves -> Listing enabled." });
    }
    if (q.includes("roi")) {
      return NextResponse.json({ reply: "ROI shown in Investor > Projects uses live synthetic market + ARIMA forecast." });
    }
    if (q.includes("carbon")) {
      return NextResponse.json({ reply: "Carbon credits increase when trades are completed and energy is delivered." });
    }
    if (q.includes("wallet")) {
      return NextResponse.json({ reply: "Wallet is virtual: Add funds -> Pay via wallet for buy/subscription/investment." });
    }
    if (q.includes("map") || q.includes("nearby")) {
      return NextResponse.json({ reply: "Buyers Map scans your location and shows nearby buyer opportunities from orders/subscriptions." });
    }

    return NextResponse.json({
      reply: "Unsupported command. Type 'help' to see allowed commands.",
    });
  } catch (e) {
    return NextResponse.json({ reply: e instanceof Error ? e.message : "Something went wrong. Try again." });
  }
}
