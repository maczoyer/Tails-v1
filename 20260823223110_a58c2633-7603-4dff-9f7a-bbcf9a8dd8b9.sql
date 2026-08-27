DROP POLICY IF EXISTS "Picks are publicly readable" ON public.wave_picks;

CREATE POLICY "Free picks are publicly readable"
ON public.wave_picks
FOR SELECT
TO anon, authenticated
USING (tier = 'FREE');

CREATE POLICY "Pro members can read all picks"
ON public.wave_picks
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.subscriptions s
    WHERE s.user_id = auth.uid()
      AND s.status IN ('active', 'trialing')
  )
);