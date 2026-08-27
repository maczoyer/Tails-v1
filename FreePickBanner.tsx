import { ArrowRight, BookmarkPlus, Clock } from "lucide-react";
import { useState } from "react";
import { TailItModal } from "@/components/TailItModal";
import { NextScanChip } from "@/components/slate/DropGate";
import type { BetPick } from "@/types/tails";

export function FreePickBanner({
  pick,
  onOpenSheet,
}: {
  pick: BetPick;
  onOpenSheet: () => void;
}) {
  const [tail, setTail] = useState(false);
  const stats = [
    { label: "Model Edge", value: `+${pick.evPercentage}%`, cls: "text-ev" },
    { label: "True Win Chance", value: `${(pick.trueProbability * 100).toFixed(1)}%`, cls: "text-av" },
    { label: "Suggested Bet", value: `${pick.units}u`, cls: "text-foreground" },
    { label: "Best Book", value: pick.bestBook, cls: "text-foreground" },
  ];

  return (
    <section className="glass relative overflow-hidden rounded-3xl border-ev/25 p-5 sm:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-ev/10 blur-3xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-ev/30 bg-ev/10 px-3 py-1 text-[10px] font-bold tracking-widest text-ev">
          FREE DAILY PICK · UNLOCKED
        </span>
        <span className="flex flex-wrap items-center gap-3">
          <NextScanChip />
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3" /> {pick.gameTime}
          </span>
        </span>
      </div>

      <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-widest text-muted-foreground">
            {pick.sport} · {pick.matchup}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {pick.pickName}
            </h2>
            <span className="rounded-xl border border-ev/30 bg-ev/10 px-3 py-1 text-lg font-extrabold tabular-nums text-ev">
              {pick.odds}
            </span>
            <span className="rounded-md border border-border bg-secondary/60 px-2 py-1 text-[8px] font-bold tracking-widest text-muted-foreground">
              LOCKED AT RELEASE
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="glass rounded-xl px-3 py-2">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                {s.label}
              </div>
              <div className={`mt-0.5 text-sm font-extrabold tabular-nums ${s.cls}`}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap gap-2">
        <button
          onClick={onOpenSheet}
          className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
        >
          See How It's Calculated <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setTail(true)}
          className="glass flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-primary transition hover:border-primary/50"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          Tail It
        </button>
      </div>

      {tail && <TailItModal pick={pick} onClose={() => setTail(false)} />}
    </section>
  );
}
