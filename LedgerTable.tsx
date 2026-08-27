import { BadgeCheck } from "lucide-react";
import { settledBets } from "@/data/mockData";

const resultBadge: Record<string, string> = {
  WON: "border-ev/30 bg-ev/15 text-ev",
  LOST: "border-destructive/30 bg-destructive/15 text-destructive",
  PUSH: "border-warn/30 bg-warn/15 text-warn",
  // VOID = no action: stake refunded, zero impact on the bot's record.
  VOID: "border-border bg-secondary/60 text-muted-foreground",
};

export function LedgerTable() {
  return (
    <section className="glass rounded-2xl p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-tight">Every Finished Bet, Verified</h2>
        <span className="flex items-center gap-1.5 rounded-full border border-av/25 bg-av/10 px-2.5 py-1 text-[10px] font-bold tracking-widest text-av">
          <BadgeCheck className="h-3 w-3" />
          API VERIFIED
        </span>
      </div>

      {settledBets.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border/70 py-12 text-center">
          <p className="text-sm font-bold">No finished bets yet</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Tails went live August 21, 2026. Every win and loss lands here the moment it settles —
            verified, never cherry-picked.
          </p>
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead>
            <tr className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <th className="pb-3 pr-4">Date</th>
              <th className="pb-3 pr-4">Sport</th>
              <th className="pb-3 pr-4">Pick</th>
              <th className="pb-3 pr-4">Odds</th>
              <th className="pb-3 pr-4">Size</th>
              <th className="pb-3 pr-4">Edge</th>
              <th className="pb-3 pr-4">Result</th>
              <th className="pb-3">Proof</th>
            </tr>
          </thead>
          <tbody>
            {settledBets.map((bet) => (
              <tr key={bet.id} className="border-t border-border/60">
                <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                  {bet.gameTime}
                </td>
                <td className="py-3 pr-4">
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-secondary-foreground">
                    {bet.sport}
                  </span>
                </td>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-foreground">{bet.pickName}</div>
                  <div className="text-[10px] text-muted-foreground">{bet.matchup}</div>
                </td>
                <td className="py-3 pr-4 tabular-nums font-semibold">{bet.odds}</td>
                <td className="py-3 pr-4 tabular-nums">{bet.units}u</td>
                <td className="py-3 pr-4 tabular-nums font-bold text-ev">
                  +{bet.evPercentage}%
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wider ${resultBadge[bet.status]}`}
                  >
                    {bet.status}
                  </span>
                </td>
                <td className="py-3">
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-av">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}