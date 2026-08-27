import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const WAVE_COLS =
  "id, wave, wave_date, status, note, games_scanned, picks_posted, created_at";

export type SlateWave = {
  id: string;
  wave: string;
  wave_date: string;
  status: string;
  note: string;
  games_scanned: number;
  picks_posted: number;
  created_at: string;
};

export type SlatePickRow = Database["public"]["Tables"]["wave_picks"]["Row"];

export type LatestSlate =
  | { everRan: false; wave: null; picks: SlatePickRow[] }
  | { everRan: true; wave: SlateWave; picks: SlatePickRow[] };

// Latest model wave plus only the picks the given client's role may see.
// Row-level security decides the rows: guests and non-subscribed members get
// the free daily pick; accounts with an active subscription get the full slate.
// Today's date in America/New_York — waves are keyed to the ET betting day.
function etToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function fetchLatestSlate(
  sb: SupabaseClient<Database>,
): Promise<LatestSlate> {
  // Production filter: only today's ET wave can surface. A stale wave from a
  // previous day never leaks through — the empty state is the fallback.
  const { data: waves } = await sb
    .from("pick_waves")
    .select(WAVE_COLS)
    .eq("wave_date", etToday())
    .order("created_at", { ascending: false })
    .limit(1);
  const wave = (waves?.[0] as SlateWave | undefined) ?? null;
  if (!wave) return { everRan: false, wave: null, picks: [] };
  const { data: picks } = await sb
    .from("wave_picks")
    .select("*")
    .eq("wave_id", wave.id);
  return { everRan: true, wave, picks: (picks ?? []) as SlatePickRow[] };
}

// Publishable-key client with no session — RLS treats every call as a guest.
export function publicSlateClient(): SupabaseClient<Database> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
