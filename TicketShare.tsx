import { toPng } from "html-to-image";
import { BadgeCheck, Check, Copy, Download, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { useTheme } from "@/components/Theme";
import { useUser } from "@/components/User";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const toDecimal = (american: string) => {
  const n = Number(american.replace("+", ""));
  if (!n || Number.isNaN(n)) return 0;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
};

// Tactical noise texture for the flex card — inline SVG turbulence, no asset.
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

type Range = "1d" | "1m" | "all";
const RANGES: { id: Range; label: string; tag: string }[] = [
  { id: "1d", label: "1 Day", tag: "LAST 24 HOURS" },
  { id: "1m", label: "1 Month", tag: "LAST 30 DAYS" },
  { id: "all", label: "All Time", tag: "ALL-TIME" },
];

// Bet dates are YYYY-MM-DD — pin to noon so timezone edges never shift a day.
const betTime = (date: string) => {
  const t = new Date(`${date}T12:00:00`).getTime();
  return Number.isNaN(t) ? 0 : t;
};

// Shareable ticket for the USER's bankroll. Fully theme- and accent-aware:
// every color comes from the live CSS tokens, so the exported PNG always
// matches the member's current dark/light mode and chosen accent.
export function TicketShare() {
  const { start, current, displayName, bets } = useUser();
  const { theme } = useTheme();
  const [range, setRange] = useState<Range>("all");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const startN = Number(start) || 0;
  const currentN = Number(current) || 0;
  const hasData = startN > 0;

  // Settled tails, oldest first, and each one's bankroll delta.
  // Push and void refund the stake — zero delta, like they never happened.
  const settled = [...bets.filter((b) => b.result)].sort((a, b) => a.id - b.id);
  const delta = (b: (typeof settled)[number]) =>
    b.result === "won"
      ? b.stake * (toDecimal(b.odds) - 1)
      : b.result === "lost"
        ? -b.stake
        : 0;

  // Window filter — 1 Day / 1 Month / All Time.
  const cutoff = (() => {
    if (range === "all") return null;
    const d = new Date();
    d.setDate(d.getDate() - (range === "1d" ? 1 : 30));
    return d.getTime();
  })();
  const inWindow = cutoff ? settled.filter((b) => betTime(b.date) >= cutoff) : settled;
  const beforeWindow = cutoff ? settled.filter((b) => betTime(b.date) < cutoff) : [];

  // Bankroll at the start of the window, then walk it forward.
  const rollStart = startN + beforeWindow.reduce((s, b) => s + delta(b), 0);
  let roll = rollStart;
  const pts = [rollStart];
  inWindow.forEach((b) => {
    roll += delta(b);
    pts.push(Math.round(roll * 100) / 100);
  });

  const profit = roll - rollStart;
  const rate = rollStart > 0 ? (profit / rollStart) * 100 : 0;
  const wins = inWindow.filter((b) => b.result === "won").length;
  // Win rate ignores no-action bets (push/void) so they never dilute the record.
  const graded = inWindow.filter((b) => b.result === "won" || b.result === "lost").length;
  const winRate = graded > 0 ? Math.round((wins / graded) * 100) : 0;
  const tag = RANGES.find((r) => r.id === range)?.tag ?? "ALL-TIME";

  const spark = (() => {
    if (pts.length < 2) return "";
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    return pts
      .map((v, i) => `${(i / (pts.length - 1)) * 100},${26 - ((v - min) / span) * 22}`)
      .join(" ");
  })();

  const save = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.download = "my-tails-ticket.png";
      a.href = url;
      a.click();
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section className="glass flex h-full flex-col rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-tight">Share Your Progress</h2>
        <span className="text-[10px] font-bold tracking-widest text-muted-foreground">
          FLEX-READY PNG
        </span>
      </div>

      {/* Time-frame toggles — recalculate profit, growth and win rate before export */}
      <div className="mt-3 flex justify-center gap-1.5">
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => setRange(r.id)}
            aria-pressed={range === r.id}
            className={`rounded-full px-3.5 py-1.5 text-[10px] font-bold tracking-wide transition ${
              range === r.id
                ? "bg-primary text-primary-foreground shadow-glow-primary"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-1 items-center justify-center">
        <div
          ref={ref}
          className="relative aspect-square w-full max-w-xs overflow-hidden rounded-3xl border border-border p-6"
          style={{
            // Ambient accent glows are dark-mode only — light mode stays a
            // clean, crisp card (and the exported PNG matches).
            background:
              theme === "dark"
                ? "radial-gradient(22rem 16rem at 85% -10%, color-mix(in oklab, var(--primary) 26%, transparent), transparent 60%), radial-gradient(18rem 14rem at -10% 110%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 60%), var(--card)"
                : "var(--card)",
          }}
        >
          {/* Tactical noise overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
            style={{ backgroundImage: NOISE }}
          />
          {/* Frosted inner panel */}
          <div className="pointer-events-none absolute inset-3 rounded-2xl border border-border bg-foreground/[0.03] backdrop-blur-sm" />

          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-foreground">
                <Logo className="h-3.5 w-auto" />
              </span>
              <span className="flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[8px] font-bold tracking-widest text-primary">
                <BadgeCheck className="h-2.5 w-2.5" />
                VERIFIED AI TAIL
              </span>
            </div>

            {hasData ? (
              <div>
                <div className="text-[9px] font-bold tracking-widest text-muted-foreground">
                  {(displayName || "MY BANKROLL").toUpperCase()} · {tag}
                </div>
                <div className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight text-foreground">
                  {usd(currentN)}
                </div>
                <div
                  className={`mt-1 text-xs font-bold tabular-nums ${
                    profit >= 0 ? "text-primary" : "text-destructive"
                  }`}
                >
                  {profit >= 0 ? "+" : "−"}
                  {usd(Math.abs(profit))} · {rate >= 0 ? "+" : ""}
                  {rate.toFixed(1)}%
                </div>

                {/* Sparkline */}
                {spark && (
                  <svg viewBox="0 0 100 28" className="mt-3 h-7 w-full" preserveAspectRatio="none">
                    <polyline
                      points={spark}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {/* Micro-stats */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    { k: "WIN RATE", v: inWindow.length ? `${winRate}%` : "—" },
                    { k: "SETTLED", v: String(inWindow.length) },
                    { k: "STARTED", v: usd(rollStart) },
                  ].map((s) => (
                    <div
                      key={s.k}
                      className="rounded-xl border border-border bg-secondary/60 px-1 py-1.5"
                    >
                      <div className="text-[7px] font-bold tracking-widest text-muted-foreground">
                        {s.k}
                      </div>
                      <div className="mt-0.5 text-[11px] font-extrabold tabular-nums text-primary">
                        {s.v}
                      </div>
                    </div>
                  ))}
                </div>
                {inWindow.length === 0 && range !== "all" && (
                  <p className="mt-2 text-center text-[9px] text-muted-foreground">
                    No settled tails in this window yet.
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center">
                <div className="text-sm font-bold text-muted-foreground">No settled tails yet</div>
                <p className="mt-1 text-[10px] text-muted-foreground/70">
                  Log your first tail to light this card up.
                </p>
              </div>
            )}

            <div className="text-center text-[8px] font-bold tracking-widest text-primary">
              TAILING WITH TAILS.AI
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center gap-2">
        <button
          onClick={save}
          disabled={busy}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Save Image
        </button>
        <button
          onClick={copyLink}
          className="glass flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold transition hover:text-primary"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-ev" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy Link"}
        </button>
      </div>
    </section>
  );
}
