import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { OddsMatrix } from "@/components/lines/OddsMatrix";
import { DropGate } from "@/components/slate/DropGate";

export const Route = createFileRoute("/lines")({
  head: () => ({
    meta: [
      { title: "Compare Odds — Tails.ai" },
      {
        name: "description",
        content:
          "The same bet at seven sportsbooks, side by side, with the best price highlighted. See exactly how much more you win by betting in the right place.",
      },
      { property: "og:title", content: "Compare Odds — Tails.ai" },
      {
        property: "og:description",
        content:
          "The same bet at seven sportsbooks with the best price highlighted. See how much more you win by betting in the right place.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tailsai.lovable.app/lines" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/lines" }],
  }),
  component: LinesPage,
});

function LinesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Link
        to="/"
        className="glass mb-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-bold transition hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Picks
      </Link>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Compare Odds</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Same bet, different prices at every book. The highlighted price puts the most money in
            your pocket.
          </p>
        </div>
        <span className="glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary sm:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
          5 BOOKS LIVE
        </span>
      </div>

      {/* Live odds stay hidden behind the same scan countdown as the picks feed */}
      <DropGate>
        <OddsMatrix />
      </DropGate>
    </main>
  );
}
