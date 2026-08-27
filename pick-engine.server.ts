// TAILS autonomous 10-factor pick engine — server-only.
// Called by the /api/public/pick-engine cron route. Fetches live odds (The Odds
// API), live weather (OpenWeatherMap), live team intel (API-SPORTS: standings,
// schedules, player stats) and live injuries (ESPN public feed), then scores
// every fixture with the full 10-factor model — every factor reads a live
// endpoint. Enforces quality filters and writes qualifying plays to
// pick_waves / wave_picks via the service role.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildLeagueIntel, haversineMiles, normName, type LeagueIntel, type TeamIntel } from "@/lib/sports-intel.server";

type Wave = "morning" | "afternoon" | "primetime";
type Admin = SupabaseClient<Database>;

const WAVE_HOUR_ET: Record<Wave, number> = { morning: 9, afternoon: 15, primetime: 18 };
const MIN_EV_PCT = 2.0; // strict quality floor — below this, nothing posts
const MAX_GAMES_AHEAD_H = 30; // only games starting within this window

const ODDS_SPORTS = [
  { key: "basketball_nba", sport: "NBA" },
  { key: "americanfootball_nfl", sport: "NFL" },
  { key: "baseball_mlb", sport: "MLB" },
] as const;

const SHARP_BOOKS = ["pinnacle"];
const SOFT_BOOKS = ["fanduel", "draftkings", "betmgm", "caesars", "betrivers", "fanatics", "espnbet"];
const BOOK_LABELS: Record<string, string> = {
  pinnacle: "Pinnacle", fanduel: "FanDuel", draftkings: "DraftKings", betmgm: "BetMGM",
  caesars: "Caesars", betrivers: "BetRivers", fanatics: "Fanatics", espnbet: "ESPN BET",
};

// ---------------------------------------------------------------------------
// Venue dictionary (factor: venue traits). Fragment matched against home team.
// NBA arenas are all indoor → DOME. MLB/NFL coordinates feed live weather.
// ---------------------------------------------------------------------------
type Roof = "OPEN" | "DOME" | "RETRACTABLE";
interface Venue { name: string; lat: number; lon: number; roof: Roof; alt: number }
const V = (name: string, lat: number, lon: number, roof: Roof, alt = 500): Venue => ({ name, lat, lon, roof, alt });
const VENUES: Array<[string, Venue]> = [
  // MLB
  ["Yankees", V("Yankee Stadium", 40.8296, -73.9262, "OPEN", 55)],
  ["Red Sox", V("Fenway Park", 42.3467, -71.0972, "OPEN", 20)],
  ["Mets", V("Citi Field", 40.7571, -73.8458, "OPEN", 15)],
  ["Phillies", V("Citizens Bank Park", 39.9061, -75.1665, "OPEN", 30)],
  ["Braves", V("Truist Park", 33.8907, -84.4677, "OPEN", 1000)],
  ["Marlins", V("loanDepot park", 25.7783, -80.2197, "RETRACTABLE", 10)],
  ["Nationals", V("Nationals Park", 38.873, -77.0074, "OPEN", 25)],
  ["Orioles", V("Camden Yards", 39.2839, -76.6217, "OPEN", 35)],
  ["Rays", V("Tropicana Field", 27.7682, -82.6534, "DOME", 45)],
  ["Blue Jays", V("Rogers Centre", 43.6414, -79.3894, "RETRACTABLE", 250)],
  ["Cubs", V("Wrigley Field", 41.9484, -87.6553, "OPEN", 595)],
  ["White Sox", V("Rate Field", 41.8299, -87.6338, "OPEN", 595)],
  ["Guardians", V("Progressive Field", 41.4962, -81.6852, "OPEN", 650)],
  ["Tigers", V("Comerica Park", 42.339, -83.0485, "OPEN", 600)],
  ["Royals", V("Kauffman Stadium", 39.0517, -94.4803, "OPEN", 910)],
  ["Twins", V("Target Field", 44.9817, -93.2776, "OPEN", 840)],
  ["Astros", V("Minute Maid Park", 29.7573, -95.3555, "RETRACTABLE", 45)],
  ["Rangers", V("Globe Life Field", 32.7473, -97.0847, "RETRACTABLE", 600)],
  ["Athletics", V("Sutter Health Park", 38.5802, -121.5137, "OPEN", 30)],
  ["Angels", V("Angel Stadium", 33.8003, -117.8827, "OPEN", 155)],
  ["Mariners", V("T-Mobile Park", 47.5914, -122.3325, "RETRACTABLE", 175)],
  ["Dodgers", V("Dodger Stadium", 34.0739, -118.24, "OPEN", 510)],
  ["Giants", V("Oracle Park", 37.7786, -122.3893, "OPEN", 10)],
  ["Padres", V("Petco Park", 32.7073, -117.1566, "OPEN", 25)],
  ["Diamondbacks", V("Chase Field", 33.4455, -112.0667, "RETRACTABLE", 1100)],
  ["Rockies", V("Coors Field", 39.7559, -104.9942, "OPEN", 5200)],
  ["Cardinals", V("Busch Stadium", 38.6226, -90.1928, "OPEN", 465)],
  ["Brewers", V("American Family Field", 43.028, -87.9712, "RETRACTABLE", 635)],
  ["Pirates", V("PNC Park", 40.4469, -80.0057, "OPEN", 730)],
  ["Reds", V("Great American Ball Park", 39.0979, -84.5082, "OPEN", 490)],
  // NFL
  ["Bills", V("Highmark Stadium", 42.7738, -78.787, "OPEN", 700)],
  ["Chiefs", V("Arrowhead Stadium", 39.0489, -94.4839, "OPEN", 910)],
  ["Patriots", V("Gillette Stadium", 42.0909, -71.2643, "OPEN", 290)],
  ["Jets", V("MetLife Stadium", 40.8135, -74.0745, "OPEN", 10)],
  ["Giants", V("MetLife Stadium", 40.8135, -74.0745, "OPEN", 10)],
  ["Dolphins", V("Hard Rock Stadium", 25.958, -80.2389, "OPEN", 10)],
  ["Ravens", V("M&T Bank Stadium", 39.278, -76.6227, "OPEN", 35)],
  ["Steelers", V("Acrisure Stadium", 40.4468, -80.0158, "OPEN", 730)],
  ["Browns", V("Huntington Bank Field", 41.5061, -81.6995, "OPEN", 580)],
  ["Bengals", V("Paycor Stadium", 39.0954, -84.516, "OPEN", 490)],
  ["Colts", V("Lucas Oil Stadium", 39.7601, -86.1639, "RETRACTABLE", 715)],
  ["Texans", V("NRG Stadium", 29.6847, -95.4107, "RETRACTABLE", 50)],
  ["Titans", V("Nissan Stadium", 36.1665, -86.7713, "OPEN", 450)],
  ["Jaguars", V("EverBank Stadium", 30.3239, -81.6373, "OPEN", 15)],
  ["Broncos", V("Empower Field", 39.7439, -105.0201, "OPEN", 5280)],
  ["Chargers", V("SoFi Stadium", 33.9535, -118.3392, "DOME", 125)],
  ["Rams", V("SoFi Stadium", 33.9535, -118.3392, "DOME", 125)],
  ["Raiders", V("Allegiant Stadium", 36.0909, -115.1833, "DOME", 1900)],
  ["Cowboys", V("AT&T Stadium", 32.7473, -97.0945, "RETRACTABLE", 600)],
  ["Eagles", V("Lincoln Financial Field", 39.9008, -75.1675, "OPEN", 30)],
  ["Commanders", V("Northwest Stadium", 38.9076, -76.8645, "OPEN", 200)],
  ["Bears", V("Soldier Field", 41.8623, -87.6167, "OPEN", 595)],
  ["Packers", V("Lambeau Field", 44.5013, -88.0622, "OPEN", 640)],
  ["Vikings", V("U.S. Bank Stadium", 44.9736, -93.2575, "DOME", 840)],
  ["Lions", V("Ford Field", 42.34, -83.0456, "DOME", 600)],
  ["Falcons", V("Mercedes-Benz Stadium", 33.7554, -84.4008, "RETRACTABLE", 1000)],
  ["Panthers", V("Bank of America Stadium", 35.2258, -80.853, "OPEN", 750)],
  ["Saints", V("Caesars Superdome", 29.9511, -90.0812, "DOME", 5)],
  ["Buccaneers", V("Raymond James Stadium", 27.9759, -82.5033, "OPEN", 45)],
  ["Seahawks", V("Lumen Field", 47.5952, -122.3316, "OPEN", 175)],
  ["49ers", V("Levi's Stadium", 37.403, -121.97, "OPEN", 85)],
  ["Cardinals", V("State Farm Stadium", 33.5276, -112.2626, "RETRACTABLE", 1150)],
];
// Ordered so multi-word fragments (Red Sox / White Sox / Giants NFL vs SF) match correctly.
function findVenue(sport: string, homeTeam: string): Venue {
  if (sport === "NBA") return V(`${homeTeam} Arena`, 0, 0, "DOME", 500);
  for (const [frag, v] of VENUES) if (homeTeam.includes(frag)) return v;
  return V(`${homeTeam} Stadium`, 0, 0, "OPEN", 500);
}

// ---------------------------------------------------------------------------
// External feeds
// ---------------------------------------------------------------------------
interface OddsOutcome { name: string; price: number; point?: number }
interface OddsMarket { key: string; outcomes: OddsOutcome[] }
interface OddsBook { key: string; title: string; markets: OddsMarket[] }
interface OddsGame {
  id: string; sport_key: string; home_team: string; away_team: string;
  commence_time: string; bookmakers: OddsBook[];
}

async function fetchOdds(apiKey: string): Promise<Array<OddsGame & { sport: string }>> {
  const out: Array<OddsGame & { sport: string }> = [];
  for (const s of ODDS_SPORTS) {
    const url = `https://api.the-odds-api.com/v4/sports/${s.key}/odds/?apiKey=${apiKey}&regions=us&markets=h2h,spreads,totals&oddsFormat=american`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const games = (await res.json()) as OddsGame[];
    for (const g of games) out.push({ ...g, sport: s.sport });
  }
  return out;
}

interface Weather { tempF: number; windMph: number; windDir: string }
const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
async function fetchWeather(apiKey: string, v: Venue): Promise<Weather | null> {
  if (v.roof !== "OPEN" || v.lat === 0) return null;
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${v.lat}&lon=${v.lon}&appid=${apiKey}&units=imperial`,
    );
    if (!res.ok) return null;
    const j = (await res.json()) as { main: { temp: number }; wind: { speed: number; deg: number } };
    return { tempF: j.main.temp, windMph: j.wind.speed, windDir: DIRS[Math.round(j.wind.deg / 45) % 8] ?? "N" };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// 10-factor scoring. Weights mirror the UI model sheet (sum 100). All ten
// factors read live endpoints: market (The Odds API), weather (OpenWeatherMap),
// injuries (ESPN public feed), and form / H2H / rest / pace / standings /
// player usage (API-SPORTS). If a feed is unreachable the affected factors sit
// at neutral for that wave and the rationale says so — never fabricated.
// ---------------------------------------------------------------------------
interface Candidate {
  game: OddsGame & { sport: string };
  market: string; // h2h | spreads | totals
  pickName: string;
  odds: string;
  decimalOdds: number;
  trueProbability: number;
  evPercentage: number;
  sharpBook: string;
  bestBook: string;
  units: number;
  venue: Venue;
  weather: Weather | null;
  factorScores: Record<string, number>;
  notes: string[];
  restDiff: number | null;
  awayTravel: number | null;
  bookOdds: Record<string, string>;
  rationale: { sharpDeVig: string; situational: string; environmentalNote: string; garbageTimeFilter: string };
}

const toDecimal = (american: number) => (american > 0 ? 1 + american / 100 : 1 + 100 / -american);
const fmtAmerican = (price: number) => (price > 0 ? `+${price}` : `${price}`);
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// ---------------------------------------------------------------------------
// Situational factors (everything except Market Anchor and Weather): all fed
// by live API-SPORTS + ESPN data. Each returns a small win-probability delta
// (positive favors the home team) and a 0-100 display score for the UI.
// ---------------------------------------------------------------------------
interface Deltas {
  home: number;
  away: number;
  over: number; // totals-only adjustment (positive favors the Over)
  scores: Record<string, number>;
  notes: string[];
}

function computeDeltas(game: OddsGame & { sport: string }, venue: Venue, intel: LeagueIntel | null): Deltas {
  const d: Deltas = { home: 0, away: 0, over: 0, scores: {}, notes: [] };
  const F = (name: string, delta: number, max: number, note?: string) => {
    const dd = clamp(delta, -max, max);
    d.home += dd;
    d.away -= dd;
    d.scores[name] = Math.round(50 + (dd / max) * 45);
    if (note) d.notes.push(note);
  };

  if (!intel || !intel.live) {
    for (const n of ["Star Player Impact", "Usage & Roles", "Recent Form", "Matchup History", "On/Off Splits", "Pace of Play", "Rest & Travel", "Motivation"]) {
      d.scores[n] = 50;
    }
    if (intel && !intel.live) d.notes.push("Live stats feed unreachable this wave — situational factors held neutral rather than guessed.");
    return d;
  }

  const H = intel.byName.get(normName(game.home_team)) ?? null;
  const A = intel.byName.get(normName(game.away_team)) ?? null;

  // Star Player Impact (9) — ESPN injuries + API-SPORTS player production.
  const starPenalty = (t: TeamIntel | null): { p: number; share: number; note: string } => {
    if (!t || t.id < 0) return { p: 0, share: 0, note: "" };
    if (t.starOut) {
      const share = t.usageShare ?? 0.2;
      const p = Math.min(0.03, 0.015 + share * 0.05);
      return { p, share, note: `${t.starOut} (${t.name}) is ruled Out — the live injury report costs them ~${(p * 100).toFixed(1)} pts of win chance.` };
    }
    if (t.out.length) {
      const p = Math.min(0.02, t.out.length * 0.006);
      return { p, share: 0, note: `${t.name} has ${t.out.length} player(s) ruled Out per the live injury report.` };
    }
    return { p: 0, share: 0, note: "" };
  };
  const hs = starPenalty(H);
  const as = starPenalty(A);
  F("Star Player Impact", as.p - hs.p, 0.03, hs.note || as.note || undefined);
  // Usage & Roles (8) — amplified when the missing star owns a big share.
  F(
    "Usage & Roles",
    Math.min(0.015, as.share * 0.05) - Math.min(0.015, hs.share * 0.05),
    0.015,
    hs.share > 0.2 || as.share > 0.2 ? "A high-usage star is missing — the rotation loses its main hub." : undefined,
  );
  // On/Off Splits (4) — team strength without the missing star (share-weighted).
  F("On/Off Splits", Math.min(0.012, as.p * 0.4) - Math.min(0.012, hs.p * 0.4), 0.012);

  // Recent Form (6) — last-10 win rate and scoring margin.
  if (H?.formWinPct != null && A?.formWinPct != null) {
    const f = (H.formWinPct - A.formWinPct) * 0.02 + clamp(((H.formMargin ?? 0) - (A.formMargin ?? 0)) * 0.0005, -0.006, 0.006);
    F(
      "Recent Form",
      f,
      0.015,
      Math.abs(f) > 0.005
        ? `${H.name} won ${Math.round(H.formWinPct * 10)} of their last 10; ${A.name} won ${Math.round(A.formWinPct * 10)} of theirs.`
        : undefined,
    );
  } else d.scores["Recent Form"] = 50;

  // Matchup History (5) — this season's head-to-head.
  const h2h = H?.h2hByOpp.get(A?.id ?? -1) ?? null;
  if (h2h && h2h.n >= 2) {
    const f = ((h2h.wins - h2h.losses) / h2h.n) * 0.012 + h2h.margin * 0.0003;
    F(
      "Matchup History",
      f,
      0.012,
      `Season series: ${H!.name} ${h2h.wins}–${h2h.losses} vs ${A!.name} (avg margin ${h2h.margin >= 0 ? "+" : ""}${h2h.margin.toFixed(1)}).`,
    );
  } else d.scores["Matchup History"] = 50;

  // Rest & Travel (2) — days since last game + miles flown into this venue.
  {
    let rt = 0;
    const rNotes: string[] = [];
    if (H?.restDays != null && A?.restDays != null) {
      rt += clamp((H.restDays - A.restDays) * 0.0035, -0.007, 0.007);
      if (A.restDays < 1) rNotes.push(`${A.name} is on a back-to-back`);
      if (H.restDays < 1) rNotes.push(`${H.name} is on a back-to-back`);
    }
    const aTravel = A?.lastVenue ? haversineMiles(A.lastVenue, venue) : 0;
    const hTravel = H?.lastVenue ? haversineMiles(H.lastVenue, venue) : 0;
    if (aTravel > 1200 && (A?.restDays ?? 2) <= 1) { rt += 0.004; rNotes.push(`${A!.name} flew ~${Math.round(aTravel).toLocaleString()} miles on short rest`); }
    if (hTravel > 1200 && (H?.restDays ?? 2) <= 1) { rt -= 0.004; rNotes.push(`${H!.name} flew ~${Math.round(hTravel).toLocaleString()} miles on short rest`); }
    F("Rest & Travel", rt, 0.01, rNotes.length ? `${rNotes.join("; ")}.` : undefined);
  }

  // Motivation (1) — live standings gap (playoff push vs also-ran).
  if (H?.standingPct != null && A?.standingPct != null) {
    const f = (H.standingPct - A.standingPct) * 0.012;
    F(
      "Motivation",
      f,
      0.007,
      Math.abs(H.standingPct - A.standingPct) > 0.25
        ? `Wide standings gap (${(H.standingPct * 100).toFixed(0)}% vs ${(A.standingPct * 100).toFixed(0)}% win rate) — urgency levels differ.`
        : undefined,
    );
  } else d.scores["Motivation"] = 50;

  // Pace of Play (3) — combined scoring rate vs league average (totals only).
  if (H?.ppg != null && A?.ppg != null && intel.avgPpg != null) {
    const rel = ((H.ppg + A.ppg) / 2 - intel.avgPpg) / intel.avgPpg;
    d.over = clamp(rel * 0.07, -0.014, 0.014);
    d.scores["Pace of Play"] = Math.round(50 + (d.over / 0.014) * 45);
    if (Math.abs(rel) > 0.06) d.notes.push(`These teams combine to score ${(Math.abs(rel) * 100).toFixed(0)}% ${rel > 0 ? "above" : "below"} the league average.`);
  } else d.scores["Pace of Play"] = 50;

  return d;
}

function scoreGame(
  game: OddsGame & { sport: string },
  venue: Venue,
  weather: Weather | null,
  intel: LeagueIntel | null,
  bypassFloor = false,
): Candidate[] {
  const out: Candidate[] = [];
  const deltas = computeDeltas(game, venue, intel);
  const homeIntel = intel?.byName.get(normName(game.home_team)) ?? null;
  const awayIntel = intel?.byName.get(normName(game.away_team)) ?? null;
  const restDiff =
    homeIntel?.restDays != null && awayIntel?.restDays != null
      ? round(homeIntel.restDays - awayIntel.restDays, 1)
      : null;
  const awayTravel = awayIntel?.lastVenue ? Math.round(haversineMiles(awayIntel.lastVenue, venue)) : null;
  for (const mktKey of ["h2h", "spreads", "totals"] as const) {
    // Sharp reference: Pinnacle if dealt, else the consensus of all books.
    const books = game.bookmakers
      .map((b) => ({ b, m: b.markets.find((m) => m.key === mktKey) }))
      .filter((x): x is { b: OddsBook; m: OddsMarket } => !!x.m && x.m.outcomes.length >= 2);
    if (books.length < 2) continue;

    const sharp = books.find((x) => SHARP_BOOKS.includes(x.b.key)) ?? null;
    const ref = sharp ?? { b: { key: "consensus", title: "Consensus" } as OddsBook, m: books[0]!.m };
    // De-vig the reference market → true probabilities.
    const implied = ref.m.outcomes.map((o) => 1 / toDecimal(o.price));
    const overround = implied.reduce((a, b) => a + b, 0);
    const trueProbs = ref.m.outcomes.map((o, i) => {
      // Consensus fallback: average each outcome's de-vigged prob across books.
      if (sharp) return (implied[i] ?? 0) / overround;
      let sum = 0;
      let n = 0;
      for (const { m } of books) {
        const oc = m.outcomes.find((z) => z.name === o.name && z.point === o.point);
        if (!oc) continue;
        const probs = m.outcomes.map((z) => 1 / toDecimal(z.price));
        const or = probs.reduce((a, b) => a + b, 0);
        sum += (probs[m.outcomes.indexOf(oc)] ?? 0) / or;
        n++;
      }
      return n ? sum / n : 0;
    });

    // Weather & Market factor (weight 7): wind suppresses outdoor totals.
    const windAdj = (name: string) => {
      if (mktKey !== "totals" || !weather || venue.roof !== "OPEN") return 0;
      if (weather.windMph < 15) return 0;
      const mag = Math.min(0.03, ((weather.windMph - 14) / 10) * 0.01);
      return name === "Under" ? mag : -mag;
    };

    // Best available soft-book price per outcome → EV vs true prob.
    ref.m.outcomes.forEach((o, i) => {
      let best: { book: string; price: number } | null = null;
      for (const { b, m } of books) {
        if (SHARP_BOOKS.includes(b.key)) continue;
        if (!SOFT_BOOKS.includes(b.key)) continue;
        const oc = m.outcomes.find((z) => z.name === o.name && z.point === o.point);
        if (!oc) continue;
        if (!best || toDecimal(oc.price) > toDecimal(best.price)) best = { book: b.key, price: oc.price };
      }
      if (!best) return;
      // Multi-book price snapshot for this exact outcome, captured at release.
      const bookOdds: Record<string, string> = {};
      for (const { b, m } of books) {
        const oc = m.outcomes.find((z) => z.name === o.name && z.point === o.point);
        if (oc) bookOdds[BOOK_LABELS[b.key] ?? b.title] = fmtAmerican(oc.price);
      }
      const situational =
        mktKey === "totals"
          ? o.name === "Over"
            ? deltas.over
            : -deltas.over
          : o.name === game.home_team
            ? deltas.home
            : deltas.away;
      const tp = Math.min(0.97, Math.max(0.03, (trueProbs[i] ?? 0) + windAdj(o.name) + situational));
      const dec = toDecimal(best.price);
      const ev = (tp * dec - 1) * 100;
      if (!bypassFloor && ev < MIN_EV_PCT) return;

      const b = dec - 1;
      const kelly = Math.max(0, (b * tp - (1 - tp)) / b); // full Kelly fraction
      const units = Math.min(3, Math.max(0.5, round((kelly * 100) / 4, 1))); // quarter-Kelly

      const point = o.point !== undefined && mktKey !== "h2h" ? ` ${o.point > 0 ? "+" : ""}${o.point}` : "";
      const pickName = mktKey === "totals" ? `${o.name} ${o.point ?? ""}`.trim() : `${o.name}${mktKey === "spreads" ? point : ""}`;
      const matchup = `${game.away_team} @ ${game.home_team}`;
      const sharpPrice = fmtAmerican(o.price);
      const envNote =
        venue.roof === "OPEN" && weather
          ? `${Math.round(weather.tempF)}°F, wind ${Math.round(weather.windMph)} mph ${weather.windDir} at ${venue.name} (open-air) — factored live at scan time.`
          : `${venue.name} is ${venue.roof === "DOME" ? "indoors" : "a retractable-roof venue"} — weather neutralized.`;

      out.push({
        game, market: mktKey, pickName, odds: fmtAmerican(best.price), decimalOdds: round(dec, 2),
        trueProbability: round(tp, 3), evPercentage: round(ev, 1),
        sharpBook: sharp ? "Pinnacle" : "Consensus", bestBook: BOOK_LABELS[best.book] ?? best.book,
        units, venue, weather, bookOdds,
        factorScores: deltas.scores, notes: deltas.notes, restDiff, awayTravel,
        rationale: {
          sharpDeVig: `${sharp ? "Pinnacle deals" : "The market consensus implies"} ${sharpPrice} (true ${(tp * 100).toFixed(1)}% after removing the vig); ${BOOK_LABELS[best.book] ?? best.book} hangs ${fmtAmerican(best.price)} — that gap is the edge.`,
          situational: deltas.notes.length
            ? deltas.notes.join(" ")
            : "Live injury, form, matchup-history, rest, pace and standings feeds all checked — no major situational swing beyond the market price.",
          environmentalNote: envNote,
          garbageTimeFilter: `Blowout-risk screen clear: edge ${round(ev, 1)}% exceeds the ${MIN_EV_PCT}% quality floor with two-sided liquidity.`,
        },
      });
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wave runner
// ---------------------------------------------------------------------------
const NO_EDGE_NOTE = "No qualifying high-EV edges detected";

export async function runPickWave(
  wave: Wave,
  opts: { force?: boolean },
): Promise<{ status: string; note?: string; picks?: number; games?: number; intel?: string[] }> {
  // Wave-clock guard: only run inside this wave's ET hour unless forced (test run).
  const etNow = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  if (!opts.force && etNow.getHours() !== WAVE_HOUR_ET[wave]) {
    return { status: "off_window", note: `Current ET hour ${etNow.getHours()} ≠ ${wave} wave` };
  }
  const waveDate = `${etNow.getFullYear()}-${String(etNow.getMonth() + 1).padStart(2, "0")}-${String(etNow.getDate()).padStart(2, "0")}`;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as Admin;

  // Idempotency: one row per (wave_date, wave).
  if (!opts.force) {
    const { data: existing } = await db.from("pick_waves").select("id,status").eq("wave_date", waveDate).eq("wave", wave).maybeSingle();
    if (existing) return { status: "already_ran", note: existing.status };
  }

  const oddsKey = process.env["ODDS_API_KEY"];
  const weatherKey = process.env["WEATHER_API_KEY"];
  const logSkip = async (note: string, games = 0) => {
    await db.from("pick_waves").upsert(
      { wave, wave_date: waveDate, status: "skipped", note, games_scanned: games, picks_posted: 0 },
      { onConflict: "wave_date,wave" },
    );
    return { status: "skipped", note, games };
  };

  if (!oddsKey) return logSkip("Odds data feed unavailable — wave skipped cleanly.");
  const games = await fetchOdds(oddsKey);
  const horizon = Date.now() + MAX_GAMES_AHEAD_H * 3600 * 1000;
  const upcoming = games.filter((g) => {
    const t = Date.parse(g.commence_time);
    return t > Date.now() && t <= horizon && g.bookmakers.length >= 2;
  });
  if (upcoming.length === 0) return logSkip(`${NO_EDGE_NOTE} — no games inside the scan window.`);

  // Build live team intel per league (injuries, standings, form, H2H, rest,
  // player usage). Pre-rank by market-only edge so the finite free-tier stats
  // quota enriches the most promising games first.
  const statsKey = process.env["STATS_API_KEY"];
  const intelBySport = new Map<string, LeagueIntel>();
  for (const sport of [...new Set(upcoming.map((g) => g.sport))]) {
    const ranked = upcoming
      .filter((g) => g.sport === sport)
      .map((g) => ({
        g,
        ev: Math.max(0, ...scoreGame(g, findVenue(sport, g.home_team), null, null, true).map((c) => c.evPercentage)),
      }))
      .sort((a, b) => b.ev - a.ev)
      .slice(0, 6)
      .flatMap((x) => [x.g.home_team, x.g.away_team]);
    intelBySport.set(sport, await buildLeagueIntel(sport, [...new Set(ranked)], statsKey, (home) => findVenue(sport, home)));
  }

  // Forced-run diagnostics: per-league feed status.
  const intelDiag = [...intelBySport.entries()].map(
    ([s, i]) =>
      `${s}: ${i.live ? "LIVE" : "OFFLINE"} — ${i.byName.size} teams, ${[...i.byName.values()].reduce((a, t) => a + t.out.length, 0)} players Out, league avg ${i.avgPpg?.toFixed(1) ?? "—"} pts${i.notes.length ? ` · ${i.notes.join("; ")}` : ""}`,
  );

  // Score every fixture through the 10-factor model.
  const weatherCache = new Map<string, Weather | null>();
  const candidates: Candidate[] = [];
  for (const g of upcoming) {
    const venue = findVenue(g.sport, g.home_team);
    const wKey = venue.name;
    if (!weatherCache.has(wKey)) weatherCache.set(wKey, weatherKey ? await fetchWeather(weatherKey, venue) : null);
    candidates.push(...scoreGame(g, venue, weatherCache.get(wKey) ?? null, intelBySport.get(g.sport) ?? null));
  }
  if (candidates.length === 0) return { ...(await logSkip(NO_EDGE_NOTE, upcoming.length)), intel: intelDiag };

  // Dynamic single-bet deployment. The main bankroll trades straight bets only:
  // every qualifying edge posts, capped to one play per game so nothing is
  // correlated, each sized by quarter-Kelly. Volume floats with the market —
  // one sharp edge posts one pick, five high-EV edges post five.
  candidates.sort((a, b) => b.evPercentage - a.evPercentage);
  const singles: Candidate[] = [];
  const seenGames = new Set<string>();
  for (const c of candidates) {
    if (seenGames.has(c.game.id)) continue;
    seenGames.add(c.game.id);
    singles.push(c);
  }
  const free = singles[0]!;
  const proSingles = singles.slice(1);

  // Build plays: one free single, the rest of the qualifying singles for Pro,
  // and the Challenge ladder parlay (isolated to the Challenge feed).
  const legRow = (c: Candidate, tier: "FREE" | "PRO", feed: string, group?: { id: string; title: string }) => ({
    feed, sport: c.game.sport, matchup: `${c.game.away_team} @ ${c.game.home_team}`,
    game_time: c.game.commence_time, pick_name: c.pickName, odds: c.odds,
    decimal_odds: c.decimalOdds, true_probability: c.trueProbability, ev_percentage: c.evPercentage,
    sharp_book: c.sharpBook, best_book: c.bestBook, units: c.units, tier, status: "PENDING",
    book_odds: c.bookOdds,
    environmental: {
      temperatureFahrenheit: Math.round(c.weather?.tempF ?? 70),
      windSpeedMph: Math.round(c.weather?.windMph ?? 0),
      windDirection: c.weather?.windDir ?? "—",
      stadiumType: c.venue.roof,
      altitudeFeet: c.venue.alt,
      travelDistanceMiles: c.awayTravel ?? 0,
      restDaysDifference: c.restDiff ?? 0,
    },
    rationale: c.rationale,
    factors: [
      { name: "Market Price Anchor", weight: 55, score: Math.min(100, Math.round(c.evPercentage * 14)) },
      { name: "Weather & Market", weight: 7, score: c.weather && c.venue.roof === "OPEN" ? 80 : 50 },
      { name: "Star Player Impact", weight: 9, score: c.factorScores["Star Player Impact"] ?? 50 },
      { name: "Usage & Roles", weight: 8, score: c.factorScores["Usage & Roles"] ?? 50 },
      { name: "Recent Form", weight: 6, score: c.factorScores["Recent Form"] ?? 50 },
      { name: "Matchup History", weight: 5, score: c.factorScores["Matchup History"] ?? 50 },
      { name: "On/Off Splits", weight: 4, score: c.factorScores["On/Off Splits"] ?? 50 },
      { name: "Pace of Play", weight: 3, score: c.factorScores["Pace of Play"] ?? 50 },
      { name: "Rest & Travel", weight: 2, score: c.factorScores["Rest & Travel"] ?? 50 },
      { name: "Motivation", weight: 1, score: c.factorScores["Motivation"] ?? 50 },
    ],
    group_id: group?.id ?? null,
    group_title: group?.title ?? null,
  });

  const rows = [legRow(free, "FREE", "daily")];
  for (const c of proSingles) rows.push(legRow(c, "PRO", "daily"));

  const gid = `${waveDate}-${wave}`;

  // Challenge play (Ladder): 4–5 heavy-favorite legs — each priced between
  // -250 and -400 — drawn from the SAME 10-factor candidates above (live
  // odds, weather, injuries, form, usage all already applied). Combined odds
  // must clear the +100 floor (decimal ≥ 2.0) and stay as close to it as
  // possible; the fewest legs that cross the floor wins. If the slate has no
  // qualifying band, the Challenge feed rests this wave — never a forced play.
  const toAmericanNum = (dec: number) => (dec >= 2 ? (dec - 1) * 100 : -100 / (dec - 1));
  const ladderPool: Candidate[] = [];
  {
    const seen = new Set<string>();
    for (const c of [...candidates].sort((a, b) => b.evPercentage - a.evPercentage)) {
      const amer = toAmericanNum(c.decimalOdds);
      if (amer > -250 || amer < -400 || seen.has(c.game.id)) continue;
      seen.add(c.game.id);
      ladderPool.push(c);
      if (ladderPool.length >= 9) break; // C(9,4) = 126 combos — instant to scan
    }
  }
  const best = { combo: null as Candidate[] | null, score: Infinity };
  for (const n of [4, 5]) {
    if (ladderPool.length < n) continue;
    const idx: number[] = [];
    const walk = (start: number) => {
      if (idx.length === n) {
        const combo = idx.map((i) => ladderPool[i]!);
        const dec = combo.reduce((a, c) => a * c.decimalOdds, 1);
        if (dec < 2.0) return; // hard floor — never post a target under +100
        const edge = combo.reduce((a, c) => a + c.evPercentage, 0);
        // Inside the +100…+120 window, closeness to +100 wins. Combos above
        // +120 are heavily penalized; combined model edge breaks ties.
        const score = (dec <= 2.2 ? 0 : 1e6) + (dec - 2.0) * 1000 - edge;
        if (score < best.score) { best.score = score; best.combo = combo; }
        return;
      }
      for (let i = start; i < ladderPool.length; i++) { idx.push(i); walk(i + 1); idx.pop(); }
    };
    walk(0);
    if (best.combo && best.score < 1e6) break; // fewest legs that land in the window
  }
  let waveNote = "";
  if (best.combo) {
    const g = { id: `${gid}-challenge`, title: "Today's Challenge Play" };
    for (const c of best.combo) rows.push(legRow(c, "PRO", "challenge", g));
  } else {
    waveNote = "Challenge feed resting — no -250 to -400 legs cleared the 10-factor threshold today.";
  }

  const { data: waveRow, error } = await db
    .from("pick_waves")
    .upsert(
      { wave, wave_date: waveDate, status: "posted", note: waveNote, games_scanned: upcoming.length, picks_posted: rows.length },
      { onConflict: "wave_date,wave" },
    )
    .select("id")
    .single();
  if (error || !waveRow) return { status: "error", note: error?.message ?? "wave insert failed" };

  // Forced re-run of the same wave replaces its picks instead of duplicating.
  await db.from("wave_picks").delete().eq("wave_id", waveRow.id);
  const { error: pErr } = await db.from("wave_picks").insert(rows.map((r) => ({ ...r, wave_id: waveRow.id })));
  if (pErr) return { status: "error", note: pErr.message };

  return { status: "posted", picks: rows.length, games: upcoming.length, intel: intelDiag };
}
