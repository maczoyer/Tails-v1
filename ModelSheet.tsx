import { BrainCircuit, ChevronDown } from "lucide-react";

// The 10-factor engine. Weights sum to 100. Shared with the calculation modal.
export const factors = [
  { name: "Market Price Anchor", weight: 55, desc: "The sharpest books' true price vs what your sportsbook hangs. The heart of the engine.", bar: "bg-primary" },
  { name: "Star Player Impact", weight: 9, desc: "How much a missing or returning star shifts the true odds.", bar: "bg-ev" },
  { name: "Usage & Roles", weight: 8, desc: "Who actually touches the ball when rotations change.", bar: "bg-ev" },
  { name: "Recent Form", weight: 6, desc: "Hot and cold streaks, weighted by opponent quality.", bar: "bg-av" },
  { name: "Matchup History", weight: 5, desc: "How this specific matchup has played out before.", bar: "bg-av" },
  { name: "On/Off Splits", weight: 4, desc: "Team strength with key players on vs off the floor or field.", bar: "bg-av" },
  { name: "Pace of Play", weight: 3, desc: "Fast vs slow games change totals and variance.", bar: "bg-warn" },
  { name: "Rest & Travel", weight: 2, desc: "Back-to-backs, road trips, and timezone fatigue.", bar: "bg-warn" },
  { name: "Motivation", weight: 1, desc: "Playoff pushes vs tanking, rivalry spots, letdowns.", bar: "bg-warn" },
  { name: "Weather & Market", weight: 7, desc: "Wind, roof state, and where the smart money is moving.", bar: "bg-muted-foreground/50" },
];

export function ModelSheet() {
  return (
    <details className="glass group rounded-2xl">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BrainCircuit className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-tight">How Tails Thinks</span>
            <span className="block text-[11px] text-muted-foreground">
              The 10-factor engine behind every pick.
            </span>
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="flex h-2 w-full overflow-hidden rounded-full">
          {factors.map((f) => (
            <div key={f.name} className={f.bar} style={{ width: `${f.weight}%` }} />
          ))}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {factors.map((f) => (
            <div key={f.name} className="rounded-xl border border-border/60 bg-secondary/30 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold tabular-nums">{f.weight}%</span>
              </div>
              <div className="mt-0.5 text-xs font-bold">{f.name}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}
