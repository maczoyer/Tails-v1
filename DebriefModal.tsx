import { Check, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useUser, type MyBet } from "@/components/User";

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const toDecimal = (american: string) => {
  const n = Number(american.replace("+", ""));
  if (!n || Number.isNaN(n)) return 0;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
};

// Post-bet debrief: the first settled bet you haven't acknowledged yet pops up
// on your next visit, forcing a moment of interaction with the outcome before
// you do anything else. Process over results — one game is just noise.
export function DebriefModal() {
  const { isSignedIn, bets, current } = useUser();
  const [bet, setBet] = useState<MyBet | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;
    let seen: number[] = [];
    try {
      seen = JSON.parse(localStorage.getItem("tails-debriefed") ?? "[]");
    } catch {
      /* ignore */
    }
    const pending = [...bets].reverse().find((b) => b.result && !seen.includes(b.id));
    if (pending) setBet(pending);
  }, [isSignedIn, bets]);

  if (!bet || !bet.result) return null;

  const dec = toDecimal(bet.odds);
  const noAction = bet.result === "push" || bet.result === "void";
  const pl = bet.result === "won" ? bet.stake * (dec - 1) : noAction ? 0 : -bet.stake;
  const won = bet.result === "won";

  const acknowledge = () => {
    let seen: number[] = [];
    try {
      seen = JSON.parse(localStorage.getItem("tails-debriefed") ?? "[]");
    } catch {
      /* ignore */
    }
    localStorage.setItem("tails-debriefed", JSON.stringify([...seen, bet.id]));
    setBet(null);
  };

  return createPortal(
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-in fade-in bg-background/80 backdrop-blur-md" />
      <div className="glass relative w-full max-w-sm animate-in zoom-in-95 fade-in rounded-3xl p-6 text-center duration-200 sm:p-8">
        <span
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
            won
              ? "bg-primary/15 text-primary"
              : noAction
                ? "bg-secondary text-muted-foreground"
                : "bg-destructive/15 text-destructive"
          }`}
        >
          {won ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
        </span>

        <div className="mt-3 text-[10px] font-bold tracking-widest text-muted-foreground">
          POST-BET DEBRIEF
        </div>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight">
          {won
            ? "Your tail cashed."
            : bet.result === "push"
              ? "Push — stake returned."
              : bet.result === "void"
                ? "Void — no action, stake refunded."
                : "Your tail missed."}
        </h2>

        <div className="mt-4 rounded-2xl bg-secondary/40 p-4">
          <div className="text-sm font-bold">
            {bet.pick}{" "}
            <span className="tabular-nums text-muted-foreground">{bet.odds}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Stake
              </div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums">{usd(bet.stake)}</div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Result
              </div>
              <div
                className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                  won ? "text-primary" : pl === 0 ? "text-muted-foreground" : "text-destructive"
                }`}
              >
                {pl > 0 ? "+" : pl < 0 ? "−" : ""}
                {pl === 0 ? "$0" : usd(Math.abs(pl))}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Bankroll
              </div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums">{usd(Number(current) || 0)}</div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          {won
            ? "Nice execution. You won this the moment you logged a +EV ticket — now on to the next one, same discipline."
            : bet.result === "void"
              ? "The book ruled this one no action. Your stake is refunded and it never touched your record."
              : bet.result === "push"
                ? "Nothing gained, nothing lost. The process rolls on."
                : "One game is just variance. The edge plays out over hundreds of bets — never chase it back in one."}
        </p>

        <button
          onClick={acknowledge}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
        >
          <Check className="h-3.5 w-3.5" />
          Got it — keep executing
        </button>
      </div>
    </div>,
    document.body,
  );
}
