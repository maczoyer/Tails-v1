import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AiReveal } from "@/components/AiProcessing";
import { Greeting } from "@/components/Greeting";
import { usePro } from "@/components/Pro";
import { LedgerTable } from "@/components/dashboard/LedgerTable";
import { OddsMatrix } from "@/components/lines/OddsMatrix";
import { DropGate } from "@/components/slate/DropGate";
import { FreePickBanner } from "@/components/slate/FreePickBanner";
import { ModelSheet } from "@/components/slate/ModelSheet";
import { PickCard } from "@/components/slate/PickCard";
import { RationaleDrawer } from "@/components/slate/RationaleDrawer";
import { freePick, parlays } from "@/data/mockData";
import { useLiveSlate } from "@/lib/useLiveSlate";
import type { BetPick } from "@/types/tails";

const OG_IMG = "https://tailsai.lovable.app/__l5e/assets-v1/7c71bbc1-a3ea-4d0c-a657-45f24458852d/social-image.png";

// Home = Today's Picks. The daily slate is the default landing page.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tails AI — Autonomous Sports Picks & Live Bankroll Intelligence" },
      {
        name: "description",
        content:
          "Experience the future of sports betting intelligence. Tails leverages an autonomous 10-factor AI engine to isolate sharp value, track verified live bankrolls, and execute high-EV plays with absolute transparency.",
      },
      { property: "og:title", content: "Tails AI — Autonomous Sports Picks & Live Bankroll Intelligence" },
      {
        property: "og:description",
        content:
          "Experience the future of sports betting intelligence. Tails leverages an autonomous 10-factor AI engine to isolate sharp value, track verified live bankrolls, and execute high-EV plays with absolute transparency.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tailsai.lovable.app/" },
      { property: "og:image", content: OG_IMG },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMG },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/" }],
  }),
  component: PicksPage,
});

const tabs = {
  picks: {
    label: "Picks",
    title: "Today's Picks",
    desc: "AI-driven straight bets with full transparency.",
  },
  past: {
    label: "Past Picks",
    title: "Past Picks",
    desc: "Complete historical performance archive tracking every win, loss, and verified closing result.",
  },
  odds: {
    label: "Check Odds",
    title: "Odds Comparison",
    desc: "Real-time market lines and sportsbook price shopping to secure the best available number.",
  },
} as const;

type Tab = keyof typeof tabs;

function PicksPage() {
  const { isPro, openPaywall } = usePro();
  const [sheetBet, setSheetBet] = useState<BetPick | null>(null);
  const [tab, setTab] = useState<Tab>("picks");
  const active = tabs[tab];
  const slate = useLiveSlate();
  // Live engine data rules once a real wave has run; a skipped wave shows the
  // clean "no qualifying edges" state instead of any mock fallback.
  const fp = slate.everRan ? slate.freePick : freePick;
  // Straight bets only on the main feed; mock legs stand in before wave one.
  const tickets = slate.everRan ? slate.singles : parlays.flatMap((t) => t.legs);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Greeting srPrefix="Today's Picks — Tails.ai · " />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {active.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{active.desc}</p>
        </div>
        <div className="glass flex items-center gap-1 rounded-full p-1">
          {(Object.keys(tabs) as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                tab === t
                  ? "bg-primary text-primary-foreground shadow-glow-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tabs[t].label}
            </button>
          ))}
        </div>
      </div>

      {tab === "picks" && (
        <DropGate>
          {fp ? (
            <AiReveal>
              <FreePickBanner pick={fp} onOpenSheet={() => setSheetBet(fp)} />
            </AiReveal>
          ) : (
            <div className="glass rounded-3xl p-6 text-center">
              <div className="text-sm font-bold text-foreground">
                No qualifying high-EV edges detected
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                The model passed on the {slate.waveLabel || "latest scan"} — it only posts when the
                math clears its edge floor. Check back at the next scan.
              </p>
            </div>
          )}

          <div className="mt-4 sm:mt-6">
            <ModelSheet />
          </div>

          <div className="mb-4 mt-10 flex items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold tracking-tight">Pro Picks Feed</h3>
            {!isPro && (
              <button
                onClick={openPaywall}
                className="text-[11px] font-bold text-primary hover:brightness-110"
              >
                Unlock all with Pro →
              </button>
            )}
          </div>
          {tickets.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {tickets.map((p) => (
                <AiReveal key={p.id}>
                  <PickCard
                    pick={p}
                    locked={p.tier === "PRO" && !isPro}
                    onUnlock={openPaywall}
                    onOpenSheet={() => setSheetBet(p)}
                  />
                </AiReveal>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No extra picks posted this wave — the model only deploys straight bets that clear its
              edge floor.
            </p>
          )}
        </DropGate>
      )}

      {tab === "past" && <LedgerTable />}

      {tab === "odds" && (
        <DropGate>
          <AiReveal>
            <OddsMatrix />
          </AiReveal>
        </DropGate>
      )}

      <RationaleDrawer bet={sheetBet} onClose={() => setSheetBet(null)} />
    </main>
  );
}
