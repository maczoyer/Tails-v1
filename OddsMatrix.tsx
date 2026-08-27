import { useLiveSlate } from "@/lib/useLiveSlate";
import type { BetPick } from "@/types/tails";

// Books shown in the comparison grid. Pinnacle is the sharp reference; the rest
// are the retail books we shop for the best available price.
const BOOKS = [
  { name: "Pinnacle", sharp: true },
  { name: "DraftKings", sharp: false },
  { name: "FanDuel", sharp: false },
  { name: "BetMGM", sharp: false },
  { name: "Caesars", sharp: false },
] as const;

function OddsCell({ pick, book }: { pick: BetPick; book: (typeof BOOKS)[number] }) {
  const price = pick.bookOdds?.[book.name];
  if (!price) return <span className="text-muted-foreground/50">—</span>;
  const best = !book.sharp && pick.bestBook === book.name;
  return (
    <span
      className={`inline-block rounded-lg px-2.5 py-1 tabular-nums ${
        best
          ? "bg-ev/15 font-bold text-ev shadow-glow-ev"
          : book.sharp
            ? "font-semibold text-av"
            : "text-secondary-foreground"
      }`}
    >
      {price}
    </span>
  );
}

export function OddsMatrix() {
  const { freePick, singles, challenge } = useLiveSlate();

  // Only today's live model picks appear — nothing else is worth comparing.
  const rows: BetPick[] = [
    ...(freePick ? [freePick] : []),
    ...singles,
    ...(challenge?.legs ?? []),
  ].filter((p) => p.bookOdds && Object.keys(p.bookOdds).length > 0);

  return (
    <section className="glass rounded-2xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold tracking-tight">Odds Matrix</h2>
          <p className="mt-0.5 max-w-lg text-[10px] text-muted-foreground">
            Multi-book price shopping for today&apos;s active picks — captured during wave release
            to secure maximum market value.
          </p>
        </div>
        {rows.length > 0 && (
          <span className="text-[10px] font-bold tracking-widest text-muted-foreground">
            <span className="text-ev">■</span> BEST PRICE · <span className="text-av">■</span>{" "}
            SHARP REFERENCE
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border/60 px-4 py-12 text-center">
          <p className="text-sm font-bold tracking-tight">No Active Picks to Compare</p>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            The odds matrix populates automatically with multi-book prices whenever new picks drop
            during daily wave scans.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <th className="pb-3 pr-4">Game</th>
                <th className="pb-3 pr-4">Pick</th>
                {BOOKS.map((b) => (
                  <th key={b.name} className="pb-3 pr-4">
                    <span className={b.sharp ? "text-av" : ""}>{b.name}</span>
                    {b.sharp && (
                      <span className="ml-1 rounded border border-av/30 bg-av/10 px-1 py-px text-[8px] text-av">
                        SHARP
                      </span>
                    )}
                  </th>
                ))}
                <th className="pb-3">Edge</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((pick) => (
                <tr key={pick.id} className="border-t border-border/60">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-secondary-foreground">
                        {pick.sport}
                      </span>
                      <div>
                        <div className="font-semibold text-foreground">{pick.matchup}</div>
                        <div className="text-[10px] text-muted-foreground">{pick.gameTime}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-semibold">{pick.pickName}</td>
                  {BOOKS.map((b) => (
                    <td key={b.name} className="py-3 pr-4">
                      <OddsCell pick={pick} book={b} />
                    </td>
                  ))}
                  <td className="py-3">
                    <span className="rounded-full border border-ev/30 bg-ev/10 px-2 py-0.5 text-[10px] font-bold tabular-nums text-ev">
                      +{pick.evPercentage}%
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
