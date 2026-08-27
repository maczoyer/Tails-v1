ALTER TABLE public.wave_picks ADD COLUMN IF NOT EXISTS book_odds jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE public.global_challenge_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level integer NOT NULL DEFAULT 1,
  bankroll numeric NOT NULL DEFAULT 20,
  highest_level integer NOT NULL DEFAULT 1,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.global_challenge_state TO anon;
GRANT SELECT ON public.global_challenge_state TO authenticated;
GRANT ALL ON public.global_challenge_state TO service_role;
ALTER TABLE public.global_challenge_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Official ladder is publicly readable" ON public.global_challenge_state FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.user_challenge_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  mode text NOT NULL DEFAULT 'start',
  stake numeric NOT NULL DEFAULT 20,
  base_bankroll numeric NOT NULL DEFAULT 20,
  bankroll numeric NOT NULL DEFAULT 20,
  level integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_challenge_progress TO authenticated;
GRANT ALL ON public.user_challenge_progress TO service_role;
ALTER TABLE public.user_challenge_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members manage their own ladder run" ON public.user_challenge_progress FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;
CREATE TRIGGER update_global_challenge_state_updated_at BEFORE UPDATE ON public.global_challenge_state FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_challenge_progress_updated_at BEFORE UPDATE ON public.user_challenge_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.global_challenge_state (level, bankroll, highest_level, note) VALUES (1, 20, 1, 'Level 1 in progress');