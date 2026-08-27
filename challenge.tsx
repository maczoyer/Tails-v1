import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarX, Check, HandCoins, Lock, MoonStar, Play, RotateCcw, Rocket } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { LadderIcon } from "@/components/Logo";

import { usePro } from "@/components/Pro";
import { useUser } from "@/components/User";
import { DropGate } from "@/components/slate/DropGate";
import { ChallengeCelebration } from "@/components/challenge/FlexCard";
import { useLiveSlate } from "@/lib/useLiveSlate";
import { getOfficialLadder } from "@/lib/ladder.functions";

const GOAL = 10000;
const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// The bot's tone scales with real-time progress toward $10,000.
const toneFor = (bank: number) => {
  if (bank >= 5000) return "Tails is electric. Two clean days from history — maximum focus, same discipline.";
  if (bank >= 1280) return "Tails is loud now. The compound engine is humming — every pick still earns its place.";
  if (bank >= 320) return "Momentum building. Tails is warming up and the target is in sight.";
  if (bank >= 80) return "Rolling. Tails likes the board and keeps the stakes mechanical.";
  return "Day one energy. Quiet confidence — the bot plays the long game.";
};

const joinOptions = [
  { id: "start", icon: Rocket, label: "Tail from the start", desc: "Ride every daily play from $20." },
  { id: "now", icon: Play, label: "Jump in now", desc: "Match the bot's current roll today." },
  { id: "skip", icon: CalendarX, label: "Skip a day", desc: "Sit out anytime — the bot keeps playing regardless." },
] as const;

export const Route = createFileRoute("/challenge")({
  head: () => ({
    meta: [
      { title: "The $20 to $10,000 Challenge — Tails.ai" },
      {
        name: "description",
        content:
          "One bot-generated target parlay every active day, compounding $20 toward $10,000 in the open. Miss a day and the bot restarts clean — no chasing.",
      },
      { property: "og:title", content: "The $20 to $10,000 Challenge — Tails.ai" },
      {
        property: "og:description",
        content: "One target parlay a day, compounding $20 toward $10,000 in the open.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/challenge" }],
  }),
  component: ChallengePage,
});

// Every doubling level from the $20 start to the $10,000 summit.
const RUNGS = [20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10000];

function ChallengePage() {
  const liveSlate = useLiveSlate();
  // Live only — the official play comes straight from the database. No mocks.
  const play = liveSlate.challenge;
  const { isPro, openPaywall } = usePro();
  const { displayName } = useUser();
  const { data: official } = useQuery({
    queryKey: ["official-ladder"],
    queryFn: () => getOfficialLadder(),
    refetchInterval: 60_000,
  });
  const [bank, setBank] = useState(20);
  const [high, setHigh] = useState(20);
  const [mode, setMode] = useState<string>("start");
  // Your own ride-along stake — a separate ledger from your main bankroll.
  const [stake, setStake] = useState("20");
  const [celebrate, setCelebrate] = useState<null | { kind: "cashout" | "complete"; amount: number }>(null);

  useEffect(() => {
    const b = Number(localStorage.getItem("tails-challenge-bank"));
    if (b > 0) setBank(b);
    const m = localStorage.getItem("tails-challenge-mode");
    if (m) setMode(m);
    const s = localStorage.getItem("tails-challenge-stake");
    if (s) setStake(s);
  }, []);

  // Highest run ever reached — permanent personal record on this device.
  useEffect(() => {
    const h = Number(localStorage.getItem("tails-challenge-high")) || 0;
    if (bank > h) {
      localStorage.setItem("tails-challenge-high", String(bank));
      setHigh(bank);
    } else {
      setHigh(Math.max(h, 20));
    }
  }, [bank]);

  // Auto-celebrate a finished run once.
  useEffect(() => {
    if (bank >= GOAL && !localStorage.getItem("tails-challenge-feted")) {
      localStorage.setItem("tails-challenge-feted", "1");
      setCelebrate({ kind: "complete", amount: bank });
    }
  }, [bank]);

  const stakeN = Math.max(1, Number(stake) || 20);
  // The official Tails ladder — public, so free visitors watch the climb too.
  const officialBank = official?.bankroll ?? 20;
  const progress = Math.min(1, officialBank / GOAL);
  // The level currently being played. A level only clears once its parlay
  // settles as a win and the bankroll doubles past it — Level 1 starts live.
  const targetIdx = Math.max(
    0,
    RUNGS.reduce((acc, r, i) => (officialBank >= r ? i : acc), 0),
  );
  const isCleared = (idx: number) => idx < targetIdx;
  // Options that no longer apply to this run (past Level 1).
  const pastDayOne = officialBank > 20;
  const optionEnabled = (id: string) => !(id === "start" && pastDayOne);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            <LadderIcon className="h-7 w-7 shrink-0 text-primary" />
            The Ladder Challenge
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            $20 to $10,000. Doubling at each level. The ultimate high-octane climb for the
            sweat-seekers. Fully transparent, fully automated.
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Progress advances by levels cleared, not calendar days — the model rests whenever no
            high-EV edge exists.
          </p>
        </div>
        <span className="glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary sm:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
          LEVEL {targetIdx + 1} · LIVE
        </span>
      </div>

      {!isPro ? (
        <div className="glass flex flex-col items-center gap-3 rounded-3xl p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-extrabold tracking-tight">The Challenge is a Pro journey.</h2>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            Pro members get the bot's daily Challenge play the moment it posts, the live compounding
            tracker, and the full restart-proof rules.
          </p>
          <button
            onClick={openPaywall}
            className="mt-1 rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
          >
            Join the Challenge — Go Pro
          </button>
        </div>
      ) : (
        <>
          {/* Ride-along configuration — first, so the run is set up before tracking it */}
          <section className="glass rounded-3xl p-5 sm:p-6">
            <h2 className="text-sm font-bold tracking-tight">How do you want to ride along?</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {joinOptions.map((o) => {
                const enabled = optionEnabled(o.id);
                return (
                  <button
                    key={o.id}
                    disabled={!enabled}
                    onClick={() => {
                      setMode(o.id);
                      localStorage.setItem("tails-challenge-mode", o.id);
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      !enabled
                        ? "cursor-not-allowed border-border/40 bg-secondary/20 opacity-40"
                        : mode === o.id
                          ? "border-primary bg-primary/10 shadow-glow-primary"
                          : "border-border/60 bg-secondary/30 hover:border-primary/40"
                    }`}
                  >
                    <o.icon className="h-4 w-4 text-primary" />
                    <div className="mt-2 text-xs font-bold">{o.label}</div>
                    <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                      {o.id === "start" && pastDayOne
                        ? "Unavailable — this run already left Day 1."
                        : o.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom stake — a separate ride-along ledger */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-border/60 bg-secondary/30 p-3.5">
              <label className="text-[10px] font-bold tracking-widest text-muted-foreground">
                YOUR STAKE
              </label>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-background/60 px-2.5 py-1.5">
                <span className="text-xs font-bold text-muted-foreground">$</span>
                <input
                  value={stake}
                  inputMode="decimal"
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9.]/g, "").slice(0, 7);
                    setStake(v);
                    localStorage.setItem("tails-challenge-stake", v);
                  }}
                  className="w-16 bg-transparent text-xs font-extrabold tabular-nums outline-none"
                  aria-label="Your challenge stake"
                />
              </div>
              <p className="min-w-0 flex-1 text-[10px] leading-relaxed text-muted-foreground">
                Tracked separately from your main bankroll — the "Your ladder" column below
                compounds from this stake only and never touches your bankroll ledger.
              </p>
            </div>

            <p className="mt-3 text-[11px] text-muted-foreground">
              Heads up: Tails plays every active day no matter what you choose — skipping a day just
              means you sit that one out.
            </p>
          </section>

          {/* Live progress + bot tone */}
          <section className="glass mt-4 rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
                  CHALLENGE BANKROLL
                </div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-primary">
                  {usd(bank)}
                </div>
              </div>
              <div className="text-right text-[11px] text-muted-foreground">
                Target <span className="font-bold tabular-nums text-foreground">{usd(GOAL)}</span>
                <div className="tabular-nums">{(progress * 100).toFixed(2)}% there</div>
                <div className="tabular-nums">
                  Highest run{" "}
                  <span className="font-bold text-primary">{usd(high)}</span>
                </div>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary shadow-glow-primary transition-all duration-700"
                style={{ width: `${Math.max(1.5, progress * 100)}%` }}
              />
            </div>
            <p className="mt-3 text-xs font-semibold italic text-primary">{toneFor(bank)}</p>

            {/* Manual cash-out for members happy with the current tier */}
            {bank > 20 && bank < GOAL && (
              <button
                onClick={() => setCelebrate({ kind: "cashout", amount: bank })}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-2.5 text-xs font-bold text-primary transition hover:bg-primary/20"
              >
                <HandCoins className="h-4 w-4" />
                Cash out at {usd(bank)} — I'm happy here
              </button>
            )}
          </section>

          {/* Today's bot-generated play — hidden until the drop countdown concludes.
              When the engine posts no qualifying ladder play, the feed rests. */}
          <DropGate>
            {!play ? (
              <section className="glass mt-4 flex items-start gap-3 rounded-3xl p-5 sm:p-6">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <MoonStar className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-xs font-bold">Model Resting Today</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    No high-probability target parlay passed the 10-factor threshold for
                    today's slate. The ladder bankroll remains safe.
                  </p>
                </div>
              </section>
            ) : (
            <section className="glass mt-4 rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold tracking-tight">{play.title}</h2>
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold tabular-nums text-primary">
                  {play.totalOdds} · +{play.combinedEV}% Model Edge
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {play.legs.map((leg) => (
                  <div
                    key={leg.id}
                    className="flex items-center gap-2.5 rounded-xl bg-secondary/50 px-3 py-2"
                  >
                    <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-secondary-foreground">
                      {leg.sport}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{leg.pickName}</div>
                      <div className="text-[10px] text-muted-foreground">{leg.matchup}</div>
                    </div>
                    <span className="ml-auto text-xs font-bold tabular-nums">{leg.odds}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                The bot stakes the current roll on one high-probability target built to roughly
                double it. A win compounds; a miss restarts clean at $20 — never a chase.
              </p>
            </section>
            )}
          </DropGate>

          {/* The Climb — dual ledgers side-by-side: the bot's roll and your stake's path */}
          <section className="glass mt-4 rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold tracking-tight">The Climb</h2>
              <span className="text-[10px] font-bold tracking-widest text-muted-foreground">
                DOUBLE-OR-RESTART · EVERY LEVEL
              </span>
            </div>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3.5 text-[9px] font-bold tracking-widest text-muted-foreground">
              <span>LEVEL</span>
              <span className="w-16 text-right">TAILS</span>
              <span className="w-16 text-right">YOUR LADDER</span>
            </div>
            <div className="mt-1.5 space-y-1.5">
              {[...RUNGS].reverse().map((amount) => {
                const idx = RUNGS.indexOf(amount);
                const reached = bank >= amount;
                const isTarget = idx === targetIdx;
                const depth = Math.min(4, Math.max(0, idx - Math.max(targetIdx, 0)));
                const yours = Math.round(stakeN * Math.pow(2, idx) * (idx === RUNGS.length - 1 ? GOAL / 10240 : 1));
                return (
                  <div
                    key={amount}
                    style={{ transform: `scale(${1 - depth * 0.015})` }}
                    className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl px-3.5 py-2.5 transition ${
                      isTarget
                        ? "border border-primary/50 bg-primary/10 shadow-glow-primary"
                        : reached
                          ? "border border-primary/20 bg-primary/5"
                          : "glass opacity-55 blur-[0.5px]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          reached
                            ? "bg-primary/20 text-primary"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {reached ? <Check className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      </span>
                      <span className="truncate text-[9px] font-bold tracking-widest text-muted-foreground">
                        {isTarget ? `LEVEL ${idx + 1} · TODAY'S TARGET` : reached ? `LEVEL ${idx + 1} · CLEARED` : `LEVEL ${idx + 1}`}
                      </span>
                    </span>
                    <span
                      className={`w-16 text-right text-xs font-bold tabular-nums ${
                        isTarget ? "text-primary" : reached ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {usd(amount)}
                    </span>
                    <span
                      className={`w-16 text-right text-xs font-bold tabular-nums ${
                        isTarget ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {usd(Math.min(yours, GOAL))}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Restart rule */}
          <section className="glass mt-4 flex items-start gap-3 rounded-3xl p-5 sm:p-6">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <RotateCcw className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-bold">The clean-restart rule</div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Miss a day and the Challenge restarts at $20 — no tilt, no chasing losses, no
                exceptions. Every run is tracked publicly from day one.
              </p>
            </div>
          </section>
        </>
      )}

      <p className="mt-8 text-center text-[11px] leading-relaxed text-muted-foreground">
        The Challenge is a tracking framework, not a promise. Every play can lose, and past
        progress never guarantees future results. Only stake what you can afford to lose.{" "}
        <Link to="/faq" className="font-bold text-primary hover:underline">
          Questions? See the FAQ.
        </Link>
      </p>

      <ChallengeCelebration
        open={celebrate !== null}
        onClose={() => setCelebrate(null)}
        name={displayName}
        start={stakeN}
        amount={celebrate?.amount ?? bank}
        goal={GOAL}
        cashedOut={celebrate?.kind === "cashout"}
      />
    </main>
  );
}
