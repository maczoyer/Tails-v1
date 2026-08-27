import { Crosshair, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { bankroll } from "@/data/mockData";
import { Tip } from "@/components/Tip";
import { glossary } from "@/data/glossary";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

// Static literal class maps so Tailwind picks up every tone variant.
const tones = {
  ev: { icon: "bg-ev/10 border-ev/25 text-ev", value: "text-ev" },
  av: { icon: "bg-av/10 border-av/25 text-av", value: "text-av" },
  warn: { icon: "bg-warn/10 border-warn/25 text-warn", value: "text-foreground" },
} as const;

export function KpiCards() {
  const { winRecord } = bankroll;
  const settled = winRecord.wins + winRecord.losses + winRecord.pushes > 0;
  const cards = [
    {
      label: "Current Bankroll",
      value: usd(bankroll.currentBalance),
      sub: settled ? `+${usd(bankroll.totalProfit)} all-time profit` : "Day one — starting fresh",
      icon: Wallet,
      tone: "ev" as const,
    },
    {
      label: "Profit Rate",
      value: settled ? `+${bankroll.roiPercentage}%` : "—",
      sub: settled
        ? `${winRecord.wins}W – ${winRecord.losses}L – ${winRecord.pushes}P`
        : "First picks settle tonight",
      icon: TrendingUp,
      tone: "ev" as const,
      tip: glossary.roi.short,
    },
    {
      label: "Beat the Close",
      value: settled ? `+${bankroll.clvStat}%` : "—",
      sub: settled ? "Getting better odds than final" : "Measured once picks close",
      icon: Crosshair,
      tone: "av" as const,
      tip: glossary.clv.short,
    },
    {
      label: "Safety Status",
      value: "Cautious 0.25x",
      sub: bankroll.circuitBreakerActive
        ? "Auto-pause: STOPPED"
        : "Auto-pause: ready",
      icon: ShieldCheck,
      tone: "warn" as const,
      tip: glossary.kelly.short,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="glass rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {card.label}
              {"tip" in card && card.tip ? <Tip text={card.tip} /> : null}
            </span>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${tones[card.tone].icon}`}
            >
              <card.icon className="h-3.5 w-3.5" />
            </span>
          </div>
          <div
            className={`mt-3 text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl ${tones[card.tone].value}`}
          >
            {card.value}
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}