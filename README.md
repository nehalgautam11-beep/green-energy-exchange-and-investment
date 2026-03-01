# Green Energy Exchange

Localized P2P Renewable Energy Marketplace – hackathon-ready SaaS with multi-role dashboards, Web3, AI, and real flows.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS 4, Zustand, Framer Motion, Recharts, Leaflet
- **Backend:** Supabase (PostgreSQL, Auth, Realtime)
- **AI:** OpenAI GPT-4o-mini
- **Web3:** Wagmi 2 + Viem, Polygon Amoy testnet
- **Deploy:** Vercel + Supabase

## Setup

1. **Clone & install**
   ```bash
   cd green-energy-exchange
   npm install
   ```

2. **Environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Edit `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` – from [Supabase Dashboard](https://supabase.com/dashboard) → Project Settings → API
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` – same place
   - `OPENAI_API_KEY` – from [OpenAI](https://platform.openai.com/api-keys)

3. **Supabase schema**
   Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.

4. **Run dev server**
   ```bash
   npm run dev
   ```

5. **Demo without Supabase**
   The app runs with mock data if env vars are missing. Auth and real DB features require Supabase.

## User Roles

- **Producer** – List solar/biogas/wind, AI pricing, buyers map, carbon credits
- **Consumer** – Search energy, one-click buy, subscriptions, live tracking
- **Investor** – ROI dashboard, Energy NFTs, dividends, risk score
- **Admin** – Compliance, fraud alerts, MNRE checker, analytics

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/energy/list` | Create energy listing |
| GET | `/api/energy/nearby?lat=&lng=&radius=` | Nearby listings |
| POST | `/api/trade/buy` | Buy energy (trade) |
| GET | `/api/governance/stats` | Platform stats |
| POST | `/api/ai/chat` | AI chatbot |
| GET | `/api/wallet/balance` | User wallet balance |

## Pages

- `/` – Landing
- `/login`, `/signup` – Auth
- `/consumer`, `/producer`, `/investor`, `/admin` – Role dashboards
- `/wallet`, `/settings` – Shared
- Producer: `/producer/list`, `/producer/map`
- Consumer: `/consumer/search`, `/consumer/subscriptions`, `/consumer/orders`
- Investor: `/investor/projects`, `/investor/analytics`, `/investor/nfts`
- Admin: `/admin/compliance`, `/admin/fraud`, `/admin/subsidy`, `/admin/analytics`
