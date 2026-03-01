import { NextResponse } from "next/server";
import OpenAI from "openai";
import { getRecentListings } from "@/lib/db";

function getOpenAI() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  return new OpenAI({ apiKey: key });
}

const SYSTEM_PROMPT = `You are an AI assistant for Green Energy Exchange, a P2P renewable energy marketplace in India.
Users can be Producers (solar/biogas/wind), Consumers (factories/hospitals/homes), Investors, or Admins.
Answer concisely about: cheapest energy, ROI, subsidies (MNRE), carbon credits, listings, and platform stats.
Use ₹ for rupees, kWh for energy. Be helpful and specific. If you don't have live data, give realistic examples.`;

export async function POST(request: Request) {
  try {
    const { message } = (await request.json()) as { message: string };
    if (!message?.trim()) return NextResponse.json({ error: "Message required" }, { status: 400 });

    const listings = await getRecentListings(10);

    const context = listings?.length
      ? `Sample active listings: ${JSON.stringify(listings.map((x) => ({ type: x.type, kwh: x.kwh, price: x.price, lat: x.lat, lng: x.lng })) )}`
      : "No active listings. Use example: Solar ₹5.2/kWh, Biogas ₹4.8/kWh, Wind ₹6.2/kWh.";

    const openai = getOpenAI();
    if (!openai) {
      return NextResponse.json({
        reply: "AI chat is not configured. Add OPENAI_API_KEY to enable. Example: Cheapest biogas? Try ₹4.8/kWh from nearby producers.",
      });
    }
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n${context}` },
        { role: "user", content: message },
      ],
      max_tokens: 256,
    });

    const reply = completion.choices[0]?.message?.content ?? "I couldn't generate a response.";
    return NextResponse.json({ reply });
  } catch (e) {
    const err = e as Error;
    if (err.message?.includes("API key")) {
      return NextResponse.json({
        reply: "AI chat is not configured. Add OPENAI_API_KEY to enable. Example: Cheapest biogas? Try ₹4.8/kWh from nearby producers.",
      });
    }
    return NextResponse.json({ reply: "Something went wrong. Try again." });
  }
}
