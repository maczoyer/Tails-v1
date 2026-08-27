import { useQuery } from "@tanstack/react-query";
import { getLatestSlate, getLatestSlateAuthed } from "@/lib/picks.functions";
import { useUser } from "@/components/User";
import type { BetPick, EnvironmentalFactor, ParlayTicket } from "@/types/tails";
import type { LatestSlate } from "@/lib/picks.server";

type Slate = LatestSlate;
type Row = Slate extends { picks: (infer R)[] } ? R : never;

const fmtGameTime = (iso: string | null) => {
  if (!iso) return "Today";
  const d = new Date(iso);
  return (
    d.toLocaleString("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    }) + " ET"
  );
};

const toAmerican = (dec: number) =>
  dec >= 2 ? `+${Math.round((dec - 1) * 100)}` : `-${Math.round(100 / (dec - 1))}`;

function toBetPick(r: Row): BetPick {
  return {
    id: r.id,
    sport: r.sport as BetPick["sport"],
    matchup: r.matchup,
    gameTime: fmtGameTime(r.game_time),
    pickName: r.pick_name,
    odds: r.odds,
    decimalOdds: Number(r.decimal_odds),
    trueProbability: Number(r.true_probability),
    evPercentage: Number(r.ev_percentage),
    sharpBook: r.sharp_book,
    bestBook: r.best_book,
    units: Number(r.units),
    tier: r.tier as BetPick["tier"],
    status: r.status as BetPick["status"],
    environmental: r.environmental as unknown as EnvironmentalFactor,
    rationale: r.rationale as unknown as BetPick["rationale"],
    bookOdds: (r.book_odds ?? {}) as Record<string, string>,
  };
}

function toTicket(groupId: string, rows: Row[]): ParlayTicket {
  const legs = rows.map(toBetPick);
  const dec = legs.reduce((a, l) => a * l.decimalOdds, 1);
  return {
    id: groupId,
    title: rows[0]?.group_title ?? "Model Parlay",
    totalOdds: toAmerican(dec),
    combinedEV: Math.round(legs.reduce((a, l) => a + l.evPercentage, 0) * 10) / 10,
    recommendedKellyStake: Math.round(legs.reduce((a, l) => a + l.units, 0) * 10) / 10,
    legs,
    tier: "PRO",
    status: "PENDING",
    correlationFactor: 0.05,
  };
}

const WAVE_LABEL: Record<string, string> = {
  morning: "Morning scan · 9:00 AM ET",
  afternoon: "Afternoon scan · 3:00 PM ET",
  primetime: "Primetime scan · 6:00 PM ET",
};

// Live slate from the autonomous 3-wave engine. Falls back to nulls before the
// first wave ever runs so pages keep their built-in day-one content.
// Guests read the guest-safe function (free pick only, enforced by RLS);
// signed-in members read as themselves so subscribers unlock the full slate.
export function useLiveSlate() {
  const { isSignedIn } = useUser();
  const { data, isPending } = useQuery({
    queryKey: ["live-slate", isSignedIn ? "member" : "guest"],
    queryFn: () => (isSignedIn ? getLatestSlateAuthed() : getLatestSlate()),
    refetchInterval: 60_000,
  });

  const empty = {
    loading: isPending,
    everRan: false,
    waveStatus: null as string | null,
    waveNote: "",
    waveLabel: "",
    freePick: null as BetPick | null,
    singles: [] as BetPick[],
    parlays: [] as ParlayTicket[],
    challenge: null as ParlayTicket | null,
  };
  if (!data || !data.everRan || !data.wave) return empty;

  const daily = data.picks.filter((r) => r.feed === "daily");
  const free = daily.find((r) => r.tier === "FREE") ?? null;

  const group = (feed: string) => {
    const byId = new Map<string, Row[]>();
    for (const r of data.picks.filter((x) => x.feed === feed && x.group_id)) {
      const k = r.group_id as string;
      byId.set(k, [...(byId.get(k) ?? []), r]);
    }
    return [...byId.entries()].map(([id, rows]) => toTicket(id, rows));
  };

  return {
    loading: false,
    everRan: true,
    waveStatus: data.wave.status,
    waveNote: data.wave.note,
    waveLabel: WAVE_LABEL[data.wave.wave] ?? data.wave.wave,
    freePick: free ? toBetPick(free) : null,
    // Main bankroll = straight bets only. Parlay construction is isolated to
    // the Ladder Challenge feed.
    singles: daily.filter((r) => r.tier === "PRO").map(toBetPick),
    parlays: group("parlay"),
    challenge: group("challenge")[0] ?? null,
  };
}
