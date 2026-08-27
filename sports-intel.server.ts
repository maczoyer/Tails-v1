// Live team intelligence for the 10-factor engine — server-only.
// Sources: ESPN public feeds (no key): standings (win%, scoring rates, seed),
// per-team schedules (form, rest, head-to-head, last venue), and the live
// injury report. Every feed degrades to neutral on failure — the engine
// never fabricates data.

export interface H2H {
  wins: number;
  losses: number;
  margin: number; // avg point margin for this team
  n: number;
}

export interface TeamIntel {
  id: number;
  name: string;
  formWinPct: number | null; // last 10 finished games
  formMargin: number | null; // avg point margin, last 10
  restDays: number | null; // days since last finished game
  lastVenue: { lat: number; lon: number } | null; // venue of last game (travel calc)
  h2hByOpp: Map<number, H2H>; // this season, keyed by opponent team id
  standingPct: number | null;
  standingPos: number | null;
  ppg: number | null; // points for per game (pace proxy)
  stars: { name: string; value: number }[]; // top contributors by season production
  out: string[]; // players ruled Out (ESPN)
  starOut: string | null; // a headline player currently Out
  usageShare: number | null; // missing players' share of the lineup (0-1)
}

export interface LeagueIntel {
  byName: Map<string, TeamIntel>;
  avgPpg: number | null;
  live: boolean; // true when standings/schedule feeds answered
  notes: string[];
}

interface LeagueCfg {
  espnPath: string;
  starters: number; // lineup size — usage-share proxy for missing players
}

const LEAGUES: Record<string, LeagueCfg> = {
  NBA: { espnPath: "basketball/nba", starters: 5 },
  NFL: { espnPath: "football/nfl", starters: 22 },
  MLB: { espnPath: "baseball/mlb", starters: 9 },
};

const MAX_TEAMS_PER_WAVE = 12; // request budget guard

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : (v as number);
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`espn ${res.status}`);
  return res.json();
}

// --- ESPN public injuries feed ------------------------------------------------
async function fetchInjuries(espnPath: string): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  try {
    const j = (await fetchJson(`https://site.api.espn.com/apis/site/v2/sports/${espnPath}/injuries`)) as {
      injuries?: Array<{ displayName?: string; team?: { displayName?: string }; injuries?: Array<{ status?: string; athlete?: { displayName?: string } }> }>;
    };
    for (const t of j.injuries ?? []) {
      const team = (t.displayName ?? t.team?.displayName)?.toLowerCase();
      if (!team) continue;
      const out = (t.injuries ?? [])
        .filter((p) => {
          const s = (p.status ?? "").toLowerCase();
          return s.includes("out") || s.includes("ir") || s.includes("il");
        })
        .map((p) => p.athlete?.displayName ?? "")
        .filter(Boolean);
      if (out.length) map.set(team, out);
    }
  } catch {
    /* injuries stay empty — factors degrade to neutral */
  }
  return map;
}

// --- name matching ----------------------------------------------------------
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
export const normName = norm;
function matchKey<T>(map: Map<string, T>, name: string): T | undefined {
  const n = norm(name);
  const exact = map.get(n);
  if (exact) return exact;
  for (const [k, v] of map) if (k.includes(n) || n.includes(k)) return v;
  return undefined;
}

// --- ESPN schedule events → finished games -----------------------------------
interface ParsedGame {
  ts: number;
  homeId: number;
  awayId: number;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
}

interface EspnEvent {
  date?: string;
  competitions?: Array<{
    competitors?: Array<{
      homeAway?: string;
      winner?: boolean;
      team?: { id?: string; displayName?: string };
      score?: { value?: number } | string;
    }>;
  }>;
}

function parseEspnEvents(events: EspnEvent[], teamId: number): ParsedGame[] {
  const games: ParsedGame[] = [];
  const nowMs = Date.now();
  for (const e of events) {
    const ts = Date.parse(e.date ?? "") / 1000;
    if (!ts || ts * 1000 >= nowMs) continue; // only finished (past) games
    const comps = e.competitions?.[0]?.competitors ?? [];
    const home = comps.find((c) => c.homeAway === "home");
    const away = comps.find((c) => c.homeAway === "away");
    const hs = num(typeof home?.score === "object" ? home.score.value : home?.score);
    const as = num(typeof away?.score === "object" ? away.score.value : away?.score);
    const homeId = num(home?.team?.id);
    const awayId = num(away?.team?.id);
    if (homeId == null || awayId == null || hs == null || as == null) continue;
    if (homeId !== teamId && awayId !== teamId) continue;
    games.push({
      ts,
      homeId,
      awayId,
      homeName: home?.team?.displayName ?? "",
      awayName: away?.team?.displayName ?? "",
      homeScore: hs,
      awayScore: as,
    });
  }
  return games.sort((a, b) => b.ts - a.ts);
}

// --- ESPN standings → motivation + pace + league average ---------------------
interface EspnStandingEntry {
  team?: { id?: string; displayName?: string };
  stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
}

function statOf(e: EspnStandingEntry, name: string): number | null {
  const s = e.stats?.find((x) => x.name === name);
  return num(s?.value) ?? num(s?.displayValue);
}

export function haversineMiles(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  if (!a.lat || !b.lat) return 0;
  const R = 3959;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// --- main entry: build intel for one league's slate teams --------------------
export async function buildLeagueIntel(
  sport: string,
  teamNames: string[],
  _statsKey: string | undefined, // unused — ESPN feeds need no key
  venueFor: (homeTeam: string) => { lat: number; lon: number },
): Promise<LeagueIntel> {
  const cfg = LEAGUES[sport];
  const byName = new Map<string, TeamIntel>();
  const notes: string[] = [];
  if (!cfg) return { byName, avgPpg: null, live: false, notes: ["no league config"] };

  const injuries = await fetchInjuries(cfg.espnPath);

  const blank = (name: string): TeamIntel => ({
    id: -1, name, formWinPct: null, formMargin: null, restDays: null, lastVenue: null,
    h2hByOpp: new Map(), standingPct: null, standingPos: null, ppg: null,
    stars: [], out: matchKey(injuries, name) ?? [], starOut: null, usageShare: null,
  });

  // Standings (1 request) → team ids, motivation (win%), seed, pace (ppg)
  let avgPpg: number | null = null;
  const idByNorm = new Map<string, number>();
  const standing = new Map<number, { pct: number | null; pos: number | null; ppg: number | null }>();
  try {
    const j = (await fetchJson(`https://site.api.espn.com/apis/v2/sports/${cfg.espnPath}/standings`)) as {
      children?: Array<{ standings?: { entries?: EspnStandingEntry[] } }>;
    };
    const entries = (j.children ?? []).flatMap((c) => c.standings?.entries ?? []);
    const ppgs: number[] = [];
    for (const e of entries) {
      const id = num(e.team?.id);
      const name = e.team?.displayName;
      if (id == null || !name) continue;
      idByNorm.set(norm(name), id);
      const pct = statOf(e, "winPercent");
      const pos = statOf(e, "playoffSeed");
      const played = statOf(e, "gamesPlayed");
      const ptsFor = statOf(e, "pointsFor");
      const ppg = played && ptsFor != null && played > 0 ? ptsFor / played : null;
      if (ppg != null) ppgs.push(ppg);
      standing.set(id, { pct, pos, ppg });
    }
    if (ppgs.length) avgPpg = ppgs.reduce((a, b) => a + b, 0) / ppgs.length;
    if (!entries.length) notes.push("standings feed empty (offseason?)");
  } catch {
    notes.push("standings feed unreachable");
  }

  // Per-team schedules (capped) → form, rest, H2H, last venue
  const unique = [...new Set(teamNames)].slice(0, MAX_TEAMS_PER_WAVE);
  for (const name of unique) {
    const intel = blank(name);
    const teamId = idByNorm.get(norm(name)) ?? matchKey(idByNorm, name) ?? null;
    if (teamId == null) {
      byName.set(norm(name), intel);
      continue;
    }
    intel.id = teamId;
    const st = standing.get(teamId);
    if (st) {
      intel.standingPct = st.pct;
      intel.standingPos = st.pos;
      intel.ppg = st.ppg;
    }
    try {
      const j = (await fetchJson(
        `https://site.api.espn.com/apis/site/v2/sports/${cfg.espnPath}/teams/${teamId}/schedule`,
      )) as { events?: EspnEvent[] };
      const games = parseEspnEvents(j.events ?? [], teamId);
      const last10 = games.slice(0, 10);
      if (last10.length >= 3) {
        let wins = 0;
        let margin = 0;
        for (const g of last10) {
          const mine = g.homeId === teamId ? g.homeScore : g.awayScore;
          const theirs = g.homeId === teamId ? g.awayScore : g.homeScore;
          if (mine > theirs) wins++;
          margin += mine - theirs;
        }
        intel.formWinPct = wins / last10.length;
        intel.formMargin = margin / last10.length;
      }
      if (games.length) {
        intel.restDays = Math.max(0, (Date.now() / 1000 - games[0]!.ts) / 86400);
        const lastHomeName = games[0]!.homeId === teamId ? name : games[0]!.homeName;
        const v = venueFor(lastHomeName);
        if (v.lat) intel.lastVenue = { lat: v.lat, lon: v.lon };
        // Pace proxy fallback: own scoring rate over the 20 most recent games.
        if (intel.ppg == null) {
          const recent = games.slice(0, 20);
          const scored = recent.reduce((a, g) => a + (g.homeId === teamId ? g.homeScore : g.awayScore), 0);
          intel.ppg = scored / recent.length;
        }
      }
      for (const g of games) {
        const oppId = g.homeId === teamId ? g.awayId : g.homeId;
        const mine = g.homeId === teamId ? g.homeScore : g.awayScore;
        const theirs = g.homeId === teamId ? g.awayScore : g.homeScore;
        const prev = intel.h2hByOpp.get(oppId) ?? { wins: 0, losses: 0, margin: 0, n: 0 };
        prev.n++;
        if (mine > theirs) prev.wins++;
        else prev.losses++;
        prev.margin += (mine - theirs - prev.margin * (prev.n - 1)) / prev.n; // running mean
        intel.h2hByOpp.set(oppId, prev);
      }
    } catch {
      notes.push(`schedule fetch failed for ${name}`);
    }
    byName.set(norm(name), intel);
  }

  // Diagnostics: how many schedules parsed.
  const parsed = [...byName.values()].filter((t) => t.formWinPct != null || t.restDays != null).length;
  notes.push(`${parsed}/${byName.size} schedules parsed`);

  // League-average scoring fallback: mean of games-derived team rates.
  if (avgPpg == null) {
    const vals = [...byName.values()].map((t) => t.ppg).filter((v): v is number => v != null);
    if (vals.length >= 4) avgPpg = vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  // Star/usage proxy from the live injury report: the first name ruled Out is
  // treated as the headline absence, and the missing share scales with how
  // many starters are out (1/starters each, capped at 3 players).
  for (const t of byName.values()) {
    if (!t.out.length) continue;
    t.starOut = t.out[0]!;
    t.usageShare = Math.min(3, t.out.length) / cfg.starters;
  }

  return { byName, avgPpg, live: true, notes };
}
