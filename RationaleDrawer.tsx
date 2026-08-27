import {
  Building2,
  CalendarClock,
  Mountain,
  Plane,
  Thermometer,
  Wind,
  X,
} from "lucide-react";
import { useState } from "react";
import { TailItModal } from "@/components/TailItModal";
import { factors } from "@/components/slate/ModelSheet";
import type { BetPick } from "@/types/tails";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export function RationaleDrawer({
  bet,
  onClose,
}: {
  bet: BetPick | null;
  onClose: () => void;
}) {
  const [bank, setBank] = useState("1000");
  const [tail, setTail] = useState(false);
  if (!bet) return null;

  const implied = 1 / bet.decimalOdds;
  const b = bet.decimalOdds - 1;
  const p = bet.trueProbability;
  const kelly = Math.max(0, (b * p - (1 - p)) / b);
  const bankrollNum = Number(bank) || 0;
  const stake = bankrollNum * (kelly / 4);

  const envTiles = [
    { icon: Thermometer, label: "Temp", value: `${bet.environmental.temperatureFahrenheit}°F` },
    { icon: Wind, label: "Wind", value: `${bet.environmental.windSpeedMph} mph ${bet.environmental.windDirection}` },
    { icon: Building2, label: "Venue", value: bet.environmental.stadiumType.replace(/_/g, " ") },
    { icon: Mountain, label: "Altitude", value: `${bet.environmental.altitudeFeet} ft` },
    { icon: Plane, label: "Travel", value: `${bet.environmental.travelDistanceMiles} mi` },
    { icon: CalendarClock, label: "Rest Diff", value: `${bet.environmental.restDaysDifference > 0 ? "+" : ""}${bet.environmental.restDaysDifference} d` },
  ];

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        aria-label="Close model sheet"
        onClick={onClose}
        className="absolute inset-0 animate-in fade-in bg-background/70 backdrop-blur-sm"
      />
      <aside className="absolute inset-y-0 right-0 w-full max-w-md animate-in slide-in-from-right overflow-y-auto border-l border-border bg-background/95 p-5 backdrop-blur-2xl duration-300 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
              {bet.sport} · {bet.matchup}
            </div>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight">
              {bet.pickName}{" "}
              <span className="tabular-nums text-ev">{bet.odds}</span>
            </h2>
            <div className="mt-1 text-[11px] text-muted-foreground">
              Best price: {bet.bestBook} · Sharp ref: {bet.sharpBook}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* True vs implied probability */}
        <div className="glass mt-6 rounded-2xl p-4">
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
            TRUE WIN CHANCE
          </div>
          {[
            { label: "Tails' estimate", value: p, cls: "text-ev", bar: "bg-ev" },
            { label: "Sportsbook's price", value: implied, cls: "text-av", bar: "bg-av" },
          ].map((row) => (
            <div key={row.label} className="mt-3">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">{row.label}</span>
                <span className={`font-bold tabular-nums ${row.cls}`}>
                  {(row.value * 100).toFixed(1)}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${row.bar}`}
                  style={{ width: `${row.value * 100}%` }}
                />
              </div>
            </div>
          ))}
          <div className="mt-3 text-[11px] text-muted-foreground">
            Edge over market:{" "}
            <span className="font-bold tabular-nums text-ev">
              +{((p - implied) * 100).toFixed(1)} pts
            </span>
          </div>
        </div>

        {/* How it's calculated — the official 10-factor engine with exact weights */}
        <div className="mt-4">
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
            HOW IT'S CALCULATED · 10-FACTOR ENGINE
          </div>
          <div className="mt-2 space-y-2">
            {factors.map((f) => (
              <div key={f.name} className="rounded-xl border border-border/60 bg-secondary/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold">{f.name}</span>
                  <span className="text-[10px] font-bold tabular-nums text-muted-foreground">
                    {f.weight}%
                  </span>
                </div>
                <div className="mt-1.5 h-1 w-full rounded-full bg-secondary">
                  <div className={`h-full rounded-full ${f.bar}`} style={{ width: `${f.weight}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tails' notes on this specific pick */}
        <div className="mt-4">
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
            WHY THIS PICK
          </div>
          <ul className="mt-2 space-y-2">
            {[
              bet.rationale.sharpDeVig,
              bet.rationale.situational,
              bet.rationale.environmentalNote,
              bet.rationale.garbageTimeFilter,
            ].map((note) => (
              <li
                key={note.slice(0, 24)}
                className="flex items-start gap-2 text-[11px] leading-relaxed text-secondary-foreground"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                {note}
              </li>
            ))}
          </ul>
        </div>

        {/* Environmental grid */}
        <div className="mt-4">
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
            ENVIRONMENTAL FEED · OPEN-METEO / ESPN
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {envTiles.map((t) => (
              <div key={t.label} className="rounded-xl border border-border/60 bg-secondary/30 p-3">
                <t.icon className="h-3.5 w-3.5 text-av" />
                <div className="mt-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                  {t.label}
                </div>
                <div className="mt-0.5 text-xs font-bold tabular-nums">{t.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Kelly calculator */}
        <div className="glass mt-4 rounded-2xl p-4">
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
            SUGGESTED BET SIZE · CAUTIOUS
          </div>
          <label className="mt-3 block text-[11px] text-muted-foreground">
            Bankroll
            <input
              value={bank}
              onChange={(e) => setBank(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="decimal"
              className="mt-1 w-full rounded-lg border border-input bg-secondary px-3 py-2 text-sm tabular-nums text-foreground outline-none focus:border-ev/50"
            />
          </label>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-secondary/50 p-2.5">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Stake</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-ev">{usd(stake)}</div>
            </div>
            <div className="rounded-xl bg-secondary/50 p-2.5">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">% of roll</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-av">
                {(kelly * 25).toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl bg-secondary/50 p-2.5">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Full formula</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-warn">
                {(kelly * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => setTail(true)}
          className="mt-4 w-full rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
        >
          Tail This Pick
        </button>
      </aside>

      {tail && <TailItModal pick={bet} onClose={() => setTail(false)} />}
    </div>
  );
}