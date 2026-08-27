import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const sliderCls =
  "w-full accent-[var(--primary)] h-1.5 cursor-pointer rounded-full appearance-none bg-secondary";

// Interactive edge simulator: drag the two probabilities and feel why the
// whole game is belief vs. price. Free for everyone — understanding edge is
// the single most important lesson Tails teaches.
export function EdgeSimulator() {
  // What the odds imply (the price) vs. what you believe (the true chance).
  const [implied, setImplied] = useState(52);
  const [belief, setBelief] = useState(57);

  const edge = belief - implied;
  // Expected profit per $100 bet, in dollars, assuming even-ish odds: a clean
  // teaching approximation — EV ≈ stake × (trueProb − impliedProb) × 2.
  const perHundred = edge * 2;
  const overHundredBets = perHundred; // $1 per bet × 100 bets ≈ same dollars
  const positive = edge > 0;

  return (
    <section className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-primary" />
        <h3 className="text-base font-extrabold tracking-tight">
          Feel the Edge: The Only Slider That Matters
        </h3>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Betting profit comes from one thing: believing something truer than the price. Drag both
        sliders and watch what a few percentage points do over 100 small bets.
      </p>

      <div className="mt-5 space-y-5">
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-muted-foreground">What the odds imply</span>
            <span className="tabular-nums text-foreground">{implied}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={85}
            value={implied}
            onChange={(e) => setImplied(Number(e.target.value))}
            aria-label="What the odds imply"
            className={`mt-2 ${sliderCls}`}
          />
          <p className="mt-1 text-[10px] text-muted-foreground/70">
            The sportsbook's price, converted into a win chance.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-muted-foreground">What you (or Tails) believe</span>
            <span className="tabular-nums text-foreground">{belief}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={85}
            value={belief}
            onChange={(e) => setBelief(Number(e.target.value))}
            aria-label="What you believe the true chance is"
            className={`mt-2 ${sliderCls}`}
          />
          <p className="mt-1 text-[10px] text-muted-foreground/70">
            Your honest estimate of the true win chance.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-secondary/50 p-3">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            Your edge
          </div>
          <div
            className={`mt-1 text-lg font-extrabold tabular-nums ${positive ? "text-primary" : "text-destructive"}`}
          >
            {edge > 0 ? "+" : ""}
            {edge}%
          </div>
        </div>
        <div className="rounded-xl bg-secondary/50 p-3">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            Per $100 bet
          </div>
          <div
            className={`mt-1 text-lg font-extrabold tabular-nums ${positive ? "text-primary" : "text-destructive"}`}
          >
            {perHundred >= 0 ? "+" : "−"}
            {usd(Math.abs(perHundred))}
          </div>
        </div>
        <div className="rounded-xl bg-secondary/50 p-3">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            Over 100 × $1
          </div>
          <div
            className={`mt-1 text-lg font-extrabold tabular-nums ${positive ? "text-primary" : "text-destructive"}`}
          >
            {overHundredBets >= 0 ? "+" : "−"}
            {usd(Math.abs(overHundredBets))}
          </div>
        </div>
      </div>

      <p
        className={`mt-4 rounded-xl border p-3.5 text-xs font-semibold leading-relaxed ${
          positive
            ? "border-primary/25 bg-primary/5 text-foreground"
            : "border-destructive/25 bg-destructive/5 text-foreground"
        }`}
      >
        {positive
          ? `A ${edge}% edge doesn't feel like much day to day — but it's exactly how the books got rich, pointed the other way. Small edge, big sample, strict sizing. That's the entire Tails philosophy.`
          : "Negative edge means you're the sportsbook's profit. Tails only flags bets where the belief beats the price — everything else is entertainment, not investment."}
      </p>
    </section>
  );
}
