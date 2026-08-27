import { createFileRoute, Link } from "@tanstack/react-router";
import { EquityChart } from "@/components/dashboard/EquityChart";
import { KpiCards } from "@/components/dashboard/KpiCards";

export const Route = createFileRoute("/tails")({
  head: () => ({
    meta: [
      { title: "Tails' Bankroll — Tails.ai" },
      {
        name: "description",
        content:
          "Watch Tails operate in the open: the bot's live bankroll, profit rate, and beat-the-close stats on a fully transparent dashboard.",
      },
      { property: "og:title", content: "Tails' Bankroll — Tails.ai" },
      {
        property: "og:description",
        content: "The bot's live bankroll and verified performance, tracked in the open.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/tails" }],
  }),
  component: TailsPage,
});

function TailsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Tails' Bankroll</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            The bot's own money, tracked in the open. Every result is verified.
          </p>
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

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Looking for every win and loss?{" "}
        <Link to="/" className="font-bold text-primary hover:underline">
          See Past Picks
        </Link>{" "}
        on the Picks page.
      </p>
    </main>
  );
}
