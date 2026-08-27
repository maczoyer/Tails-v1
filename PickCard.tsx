import { BookmarkPlus, Lock } from "lucide-react";
import { useState } from "react";
import { TailItModal } from "@/components/TailItModal";
import type { BetPick } from "@/types/tails";

// A single straight bet from the model. The main bankroll deploys these only —
// multi-leg construction lives exclusively inside the Ladder Challenge.
export function PickCard({
  pick,
  locked,
  onUnlock,
  onOpenSheet,
}: {
  pick: BetPick;
  locked: boolean;
  onUnlock: () => void;
  onOpenSheet: () => void;
}) {
  const [tail, setTail] = useState(false);

  return (
    <div className="glass relative overflow-hidden rounded-2xl">
      <div className={`p-5 ${locked ? "pointer-events-none select-none blur-md" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-secondary-foreground">
                {pick.sport}
              </span>
              <span className="rounded-full border border-warn/30 bg-warn/10 px-2 py-0.5 text-[8px] font-bold tracking-widest text-warn">
                {pick.tier}
              </span>
            </div>
            <h3 className="mt-2 truncate text-sm font-bold">{pick.pickName}</h3>
            <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {pick.matchup} · {pick.gameTime}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-extrabold tabular-nums text-ev">{pick.odds}</div>
            <div className="text-[9px] uppercase tracking-widest text-muted-foreground">
              best price
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: "Model Edge", value: `+${pick.evPercentage}%`, cls: "text-ev" },
            {
              label: "True Win Chance",
              value: `${(pick.trueProbability * 100).toFixed(1)}%`,
              cls: "text-av",
            },
            { label: "Suggested Bet", value: `${pick.units}u`, cls: "text-foreground" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-secondary/50 px-2.5 py-2">
              <div className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground">
                {s.label}
              </div>
              <div className={`mt-0.5 text-sm font-extrabold tabular-nums ${s.cls}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {!locked && (
          <div className="mt-3 flex gap-2">
            <button
              onClick={onOpenSheet}
              className="glass flex-1 rounded-full py-2 text-[11px] font-bold text-muted-foreground transition hover:text-foreground"
            >
              See How It's Calculated
            </button>
            <button
              onClick={() => setTail(true)}
              className="glass flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-[11px] font-bold text-primary transition hover:border-primary/50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Tail It
            </button>
          </div>
        )}
      </div>

      {locked && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/60 p-6 text-center">
          <span className="glass flex h-11 w-11 items-center justify-center rounded-full text-warn">
            <Lock className="h-5 w-5" />
          </span>
          <div className="text-[10px] font-bold tracking-widest text-warn">PRO LOCK</div>
          <p className="text-[11px] text-muted-foreground">
            +{pick.evPercentage}% edge · pick hidden
          </p>
          <button
            onClick={onUnlock}
            className="mt-1 rounded-full bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground shadow-glow-ev transition hover:brightness-110"
          >
            Unlock with Pro
          </button>
        </div>
      )}

      {tail && (
        <TailItModal
          pick={{ pickName: pick.pickName, matchup: pick.matchup, odds: pick.odds }}
          onClose={() => setTail(false)}
        />
      )}
    </div>
  );
}
