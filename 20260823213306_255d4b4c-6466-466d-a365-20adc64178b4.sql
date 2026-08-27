CREATE TABLE public.pick_waves (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wave text NOT NULL CHECK (wave IN ('morning','afternoon','primetime')),
  wave_date date NOT NULL,
  status text NOT NULL DEFAULT 'posted' CHECK (status IN ('posted','skipped')),
  note text NOT NULL DEFAULT '',
  games_scanned integer NOT NULL DEFAULT 0,
  picks_posted integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wave_date, wave)
);
GRANT SELECT ON public.pick_waves TO anon;
GRANT SELECT ON public.pick_waves TO authenticated;
GRANT ALL ON public.pick_waves TO service_role;
ALTER TABLE public.pick_waves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Waves are publicly readable" ON public.pick_waves FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.wave_picks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wave_id uuid NOT NULL REFERENCES public.pick_waves(id) ON DELETE CASCADE,
  feed text NOT NULL DEFAULT 'daily' CHECK (feed IN ('daily','parlay','challenge')),
  sport text NOT NULL,
  matchup text NOT NULL,
  game_time timestamptz,
  pick_name text NOT NULL,
  odds text NOT NULL,
  decimal_odds numeric NOT NULL,
  true_probability numeric NOT NULL,
  ev_percentage numeric NOT NULL,
  sharp_book text NOT NULL DEFAULT '',
  best_book text NOT NULL DEFAULT '',
  units numeric NOT NULL DEFAULT 1,
  tier text NOT NULL DEFAULT 'PRO' CHECK (tier IN ('FREE','PRO')),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','WON','LOST','PUSH','VOID')),
  environmental jsonb NOT NULL DEFAULT '{}'::jsonb,
  rationale jsonb NOT NULL DEFAULT '{}'::jsonb,
  factors jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.wave_picks TO anon;
GRANT SELECT ON public.wave_picks TO authenticated;
GRANT ALL ON public.wave_picks TO service_role;
ALTER TABLE public.wave_picks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Picks are publicly readable" ON public.wave_picks FOR SELECT TO anon, authenticated USING (true);

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule('tails-wave-morning-edt', '0 13 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"morning"}'::jsonb) AS request_id;$$);
SELECT cron.schedule('tails-wave-morning-est', '0 14 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"morning"}'::jsonb) AS request_id;$$);
SELECT cron.schedule('tails-wave-afternoon-edt', '0 19 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"afternoon"}'::jsonb) AS request_id;$$);
SELECT cron.schedule('tails-wave-afternoon-est', '0 20 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"afternoon"}'::jsonb) AS request_id;$$);
SELECT cron.schedule('tails-wave-primetime-edt', '0 22 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"primetime"}'::jsonb) AS request_id;$$);
SELECT cron.schedule('tails-wave-primetime-est', '0 23 * * *', $$SELECT net.http_post(url := 'https://project--4a8f828e-0a66-44bc-ba49-8f162e0679c9.lovable.app/api/public/pick-engine', headers := '{"Content-Type":"application/json","apikey":"sb_publishable_QVOMKICXoNPf3HNfqh42ow_QtcgwdaI"}'::jsonb, body := '{"wave":"primetime"}'::jsonb) AS request_id;$$);