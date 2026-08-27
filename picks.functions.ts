import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchLatestSlate, publicSlateClient } from "./picks.server";

// Guest-safe read of the latest model wave. Row-level security limits this to
// the free daily pick — premium picks never leave the database for anonymous
// calls, so this stays safe for SSR/prerender on public routes.
export const getLatestSlate = createServerFn({ method: "GET" }).handler(async () =>
  fetchLatestSlate(publicSlateClient()),
);

// Signed-in read of the same wave, evaluated as the calling member. RLS
// unlocks the full slate only for accounts with an active subscription;
// everyone else still receives just the free pick.
export const getLatestSlateAuthed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchLatestSlate(context.supabase));
