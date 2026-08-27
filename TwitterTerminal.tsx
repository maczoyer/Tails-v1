import { Clock, Heart, Repeat2 } from "lucide-react";
import { twitterLogs } from "@/data/mockData";

const typeMeta = {
  MORNING_FREE_PICK: { label: "FREE PICK", cls: "border-ev/30 bg-ev/10 text-ev" },
  RECAP: { label: "RECAP", cls: "border-av/30 bg-av/10 text-av" },
  BANKROLL_UPDATE: { label: "BANKROLL", cls: "border-warn/30 bg-warn/10 text-warn" },
} as const;

export function TwitterTerminal() {
  return (
    <section className="glass rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-tight">@TailsBettingAI</h2>
        <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-ev">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ev shadow-glow-ev" />
          AUTOMATION ONLINE
        </span>
      </div>
      <div className="mt-3 rounded-xl border border-border/60 bg-background/60 px-3 py-2 font-mono text-[11px] text-muted-foreground">
        <span className="text-ev">$</span> tails-bot — watching line deltas &gt; 2% · auto-post
        armed<span className="animate-pulse text-ev">▊</span>
      </div>

      <div className="mt-4 space-y-3">
        {twitterLogs.map((log) => (
          <article key={log.id} className="rounded-xl border border-border/60 bg-secondary/30 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[8px] font-bold tracking-widest ${typeMeta[log.type].cls}`}
              >
                {typeMeta[log.type].label}
              </span>
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {log.timestamp}
              </span>
              <span
                className={`ml-auto flex items-center gap-1 rounded-full border px-2 py-0.5 text-[8px] font-bold tracking-widest ${
                  log.status === "SENT"
                    ? "border-ev/30 text-ev"
                    : "border-warn/30 text-warn"
                }`}
              >
                {log.status === "SCHEDULED" && <Clock className="h-2.5 w-2.5" />}
                {log.status}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-secondary-foreground">
              {log.tweetText}
            </p>
            <div className="mt-3 flex items-center gap-4 text-[11px] tabular-nums text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5" /> {log.likes}
              </span>
              <span className="flex items-center gap-1.5">
                <Repeat2 className="h-3.5 w-3.5" /> {log.retweets}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}