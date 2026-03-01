-- Users & Profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT,
  role TEXT NOT NULL DEFAULT 'consumer' CHECK (role IN ('producer', 'consumer', 'investor', 'admin')),
  compliance_score NUMERIC DEFAULT 100,
  kwh_balance NUMERIC DEFAULT 0,
  rupees NUMERIC DEFAULT 0,
  carbon_credits NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Energy Listings
CREATE TABLE IF NOT EXISTS public.energy_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  producer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('solar', 'biogas', 'wind')),
  kwh NUMERIC NOT NULL,
  price NUMERIC NOT NULL,
  lat NUMERIC NOT NULL,
  lng NUMERIC NOT NULL,
  carbon_credits NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'cancelled', 'pending')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trades
CREATE TABLE IF NOT EXISTS public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.energy_listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kwh NUMERIC NOT NULL,
  price NUMERIC NOT NULL,
  tx_hash TEXT,
  subsidy_eligible BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kwh_per_day NUMERIC NOT NULL,
  price NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Investments / Projects
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('solar', 'biogas', 'wind')),
  capacity_kwh NUMERIC NOT NULL,
  roi NUMERIC NOT NULL,
  risk_score NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS public.investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  roi NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Platform Stats (singleton)
CREATE TABLE IF NOT EXISTS public.platform_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_trades BIGINT DEFAULT 0,
  subsidies_unlocked NUMERIC DEFAULT 0,
  co2_saved NUMERIC DEFAULT 0,
  compliance_rate NUMERIC DEFAULT 100,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.platform_stats (total_trades, subsidies_unlocked, co2_saved, compliance_rate)
SELECT 124000, 420000000, 8200000, 98.7
WHERE NOT EXISTS (SELECT 1 FROM public.platform_stats LIMIT 1);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role)
  VALUES (NEW.id, 'consumer');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Listings are viewable" ON public.energy_listings FOR SELECT USING (true);
CREATE POLICY "Producers can insert listings" ON public.energy_listings FOR INSERT WITH CHECK (auth.uid() = producer_id);
CREATE POLICY "Producers can update own listings" ON public.energy_listings FOR UPDATE USING (auth.uid() = producer_id);

CREATE POLICY "Trades are viewable" ON public.trades FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert trades" ON public.trades FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Subscriptions viewable by owner" ON public.subscriptions FOR SELECT USING (auth.uid() = consumer_id);
CREATE POLICY "Consumers can manage subscriptions" ON public.subscriptions FOR ALL USING (auth.uid() = consumer_id);

CREATE POLICY "Investments viewable by owner" ON public.investments FOR SELECT USING (auth.uid() = investor_id);
CREATE POLICY "Investors can insert investments" ON public.investments FOR INSERT WITH CHECK (auth.uid() = investor_id);

CREATE POLICY "Projects viewable" ON public.projects FOR SELECT USING (true);
CREATE POLICY "Platform stats viewable" ON public.platform_stats FOR SELECT USING (true);
