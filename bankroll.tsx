import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, PiggyBank, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { DebriefModal } from "@/components/DebriefModal";
import { FaqSection } from "@/components/FaqSection";
import { Greeting } from "@/components/Greeting";
import { MyGrowthChart } from "@/components/MyGrowthChart";
import { usePro } from "@/components/Pro";

import { TicketShare } from "@/components/TicketShare";
import { useUser } from "@/components/User";
import { EquityChart } from "@/components/dashboard/EquityChart";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { FreePickBanner } from "@/components/slate/FreePickBanner";
import { DropGate } from "@/components/slate/DropGate";
import { RationaleDrawer } from "@/components/slate/RationaleDrawer";
import { freePick, settledBets } from "@/data/mockData";
import { useLiveSlate } from "@/lib/useLiveSlate";
import type { BetPick } from "@/types/tails";

const CHALLENGE_IMG = "/__l5e/assets-v1/e4c8e8b8-65e8-4ce6-882b-90ee18169c92/ladder-challenge-light.png";

// Bankroll HQ — your bankroll (or the bot's) with growth chart, sharing, and
// the daily pick teaser. Formerly the home page.
export const Route = createFileRoute("/bankroll")({
  head: () => ({
    meta: [
      { title: "Bankroll Tracker — Tails.ai" },
      {
        name: "description",
        content:
          "Track your own bankroll next to the Tails bot's verified bankroll. Every settled tail is plotted automatically, with profit and growth calculated for you.",
      },
      { property: "og:title", content: "Bankroll Tracker — Tails.ai" },
      {
        property: "og:description",
        content:
          "Track your own bankroll next to the Tails bot's verified bankroll — profit and growth calculated automatically.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tailsai.lovable.app/bankroll" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/bankroll" }],
  }),
  component: BankrollPage,
});

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Signed-in members without a starting bankroll get a nudge straight to settings.
function BankrollSetupNotice() {
  const { isSignedIn, hasBankroll } = useUser();
  if (!isSignedIn || hasBankroll) return null;
  return (
    <section className="glass mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:mb-8 sm:p-5">
      <div className="flex items-center gap-3">
        <PiggyBank className="h-5 w-5 shrink-0 text-primary" />
        <div>
          <div className="text-sm font-bold text-foreground">Set up your bankroll</div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Add your starting amount in profile settings so Tails can track your profit
            automatically.
          </p>
        </div>
      </div>
      <Link
        to="/profile"
        className="shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
      >
        Open Profile Settings
      </Link>
    </section>
  );
}

// The user's own bankroll dashboard (Pro members who added a starting amount).
function MyBankroll() {
  const { start, current, displayName } = useUser();
  const startN = Number(start) || 0;
  const currentN = Number(current) || 0;
  const profit = currentN - startN;
  const rate = startN > 0 ? (profit / startN) * 100 : 0;

  const cards = [
    { icon: Wallet, label: "My Bankroll", value: usd(currentN), cls: "text-foreground" },
    {
      icon: TrendingUp,
      label: "My Profit",
      value: `${profit >= 0 ? "+" : "−"}${usd(Math.abs(profit))}`,
      cls: profit >= 0 ? "text-primary" : "text-destructive",
    },
    {
      icon: PiggyBank,
      label: "My Growth",
      value: `${rate >= 0 ? "+" : ""}${rate.toFixed(1)}%`,
      cls: rate >= 0 ? "text-primary" : "text-destructive",
    },
  ];

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            {displayName ? `${displayName}'s Bankroll` : "My Bankroll"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tail any Tails pick and watch it grow here. The bot's bankroll lives on the Tails page.
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="glass rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-muted-foreground">
              <c.icon className="h-3.5 w-3.5 text-primary" />
              {c.label.toUpperCase()}
            </div>
            <div className={`mt-2 text-2xl font-extrabold tabular-nums tracking-tight ${c.cls}`}>
              {c.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Quick 3-step onboarding shown to Pro members on their dashboard.
function Onboarding() {
  const steps = ["Set your bankroll", "Tail a pick", "Watch it grow"];
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      {steps.map((s, i) => (
        <div key={s} className="glass rounded-2xl p-3 text-center">
          <div className="text-[9px] font-bold tracking-widest text-primary">STEP {i + 1}</div>
          <div className="mt-1 text-[11px] font-bold sm:text-xs">{s}</div>
        </div>
      ))}
    </div>
  );
}

// Challenge art — links to the Challenge page with a crisp accent border.
// The same light-mode artwork is used in both themes; no overlay is applied.
// No hover animation — the card stays perfectly still.
function ChallengeImage() {
  return (
    <Link
      to="/challenge"
      aria-label="Open the Challenge page"
      className="relative block overflow-hidden rounded-3xl border-2 border-primary/50"
    >
      <img
        src={CHALLENGE_IMG}
        alt="The Tails Challenge: follow the bot from $20 to $10,000"
        className="w-full"
        loading="lazy"
      />
    </Link>
  );
}

// The bot's public bankroll dashboard.
function TailsBankroll() {
  return (
    <section>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            <Bot className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
            Tails Bankroll
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This is the official Tails operational bankroll, tracked publicly for you to
            evaluate performance, verify success rates, and follow along with every play.
          </p>
          {/* Young-track-record disclaimer — hides itself once enough picks have settled */}
          {settledBets.length < 10 && (
            <p className="mt-2 text-[11px] text-muted-foreground/70">
              Tails recently launched, so historical statistics are currently limited — the
              track record builds in the open as picks settle.
            </p>
          )}
        </div>
        <span className="glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary sm:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
          LIVE SYNC
        </span>
      </div>
      <KpiCards />
      <div className="mt-4 sm:mt-6">
        <EquityChart />
      </div>
    </section>
  );
}

// Compact mobile link to the free pick — sits directly above the bankroll.
function MobilePickLink() {
  const slate = useLiveSlate();
  const fp = slate.everRan ? slate.freePick : freePick;
  if (!fp) return null;
  return (
    <Link
      to="/"
      className="glass mb-4 flex items-center justify-between gap-3 rounded-2xl p-4 lg:hidden"
    >
      <div>
        <div className="text-[9px] font-bold tracking-widest text-primary">FREE DAILY PICK</div>
        <div className="mt-0.5 text-sm font-extrabold">
          {fp.pickName}{" "}
          <span className="tabular-nums text-muted-foreground">{fp.odds}</span>
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-[11px] font-bold text-primary-foreground shadow-glow-primary">
        View the Pick
      </span>
    </Link>
  );
}

function BankrollPage() {
  const { isPro } = usePro();
  const { hasBankroll } = useUser();
  const [sheetBet, setSheetBet] = useState<BetPick | null>(null);
  const slate = useLiveSlate();
  const fp = slate.everRan ? slate.freePick : freePick;
  const ownDashboard = isPro && hasBankroll;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Greeting srPrefix="Bankroll — Tails.ai · " />
      <BankrollSetupNotice />

      {/* Mobile: free pick sits directly above the bankroll dashboard */}
      <MobilePickLink />

      {ownDashboard ? (
        <>
          {/* Top band: bankroll metric cards + step guides span the full width */}
          <MyBankroll />
          <Onboarding />
          {/* Below: 2/3 growth chart + 1/3 shareable graphic, stretched to equal heights */}
          <div className="mt-4 grid items-stretch gap-4 sm:mt-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MyGrowthChart />
            </div>
            <TicketShare />
          </div>
        </>
      ) : (
        <TailsBankroll />
      )}

      {/* Mobile: Challenge art directly under the bankroll */}
      <div className="mt-4 sm:mt-6 lg:hidden">
        <ChallengeImage />
      </div>

      {/* Desktop: free pick beside the Challenge art — pick stays hidden during scan countdowns */}
      <div className="mt-6 hidden gap-4 lg:grid lg:grid-cols-2 lg:items-stretch">
        <div className="flex h-full flex-col justify-center [&>*]:w-full">
          <DropGate>
          {fp ? (
            <FreePickBanner pick={fp} onOpenSheet={() => setSheetBet(fp)} />
          ) : (
            <div className="glass rounded-3xl p-6 text-center">
              <div className="text-sm font-bold">No qualifying high-EV edges detected</div>
              <p className="mt-1 text-xs text-muted-foreground">
                The model passed on the {slate.waveLabel || "latest scan"}. Check back at the next
                scan.
              </p>
            </div>
          )}
          </DropGate>
        </div>
        <ChallengeImage />
      </div>

      {!isPro && <FaqSection />}

      <RationaleDrawer bet={sheetBet} onClose={() => setSheetBet(null)} />
      <DebriefModal />
    </main>
  );
}
