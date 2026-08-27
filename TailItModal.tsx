import { Bot, Check, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useUser } from "@/components/User";

// Anything tail-able: a single pick or a whole parlay ticket.
export interface TailTarget {
  pickName: string;
  matchup?: string;
  odds: string;
}

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const toDecimal = (american: string) => {
  const n = Number(american.replace("+", ""));
  if (!n || Number.isNaN(n)) return 0;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
};

const inputCls =
  "w-full rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-bold tabular-nums text-foreground outline-none transition focus:border-primary/50";

// "Tail It" bet logger — captures the user's own odds and stake, with a
// bankroll-based recommendation, and saves the bet on this device.
// Rendered through a portal so it always centers on the viewport, even when
// launched from inside a glass (backdrop-filter) container.
export function TailItModal({ pick, onClose }: { pick: TailTarget; onClose: () => void }) {
  const { start, current, logBet } = useUser();
  const bank = Number(current) || Number(start) || 0;
  const recommended = bank > 0 ? Math.max(5, Math.round(bank * 0.015)) : 10;

  const [odds, setOdds] = useState(pick.odds);
  const [stake, setStake] = useState(String(recommended));
  const [logging, setLogging] = useState(false);
  const [logged, setLogged] = useState(false);
  // Responsible play: Cool-Off Mode (Profile → Betting Preferences) pauses logging.
  const coolingOff =
    typeof window !== "undefined" && localStorage.getItem("tails-cooloff") === "1";

  const dec = toDecimal(odds);
  const stakeN = Number(stake) || 0;
  const payout = dec > 0 ? stakeN * dec : 0;

  // Tilt detector: anything 3x+ over the suggested size is a hero bet.
  const tilted = stakeN >= recommended * 3 && stakeN > 0;

  const log = () => {
    // On-theme algorithm scan before the bet lands in the tracker.
    setLogging(true);
    setTimeout(() => {
      logBet({
        id: Date.now(),
        pick: pick.pickName,
        ...(pick.matchup ? { matchup: pick.matchup } : {}),
        odds,
        stake: stakeN,
        date: new Date().toISOString().slice(0, 10),
      });
      setLogging(false);
      setLogged(true);
      setTimeout(onClose, 1200);
    }, 1500);
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 animate-in fade-in bg-background/70 backdrop-blur-sm"
      />
      {/* Tilt warning: a destructive screen tint while the stake is a hero bet */}
      {tilted && !logged && (
        <div className="pointer-events-none absolute inset-0 bg-destructive/15" />
      )}
      <div
        className={`glass relative w-full max-w-sm animate-in zoom-in-95 fade-in rounded-3xl p-6 duration-200 ${
          tilted && !logged ? "border-destructive/50" : ""
        }`}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-[10px] font-bold tracking-widest text-primary">TAIL IT</div>
        <h2 className="mt-1 text-lg font-extrabold tracking-tight">
          {pick.pickName}{" "}
          {pick.matchup && (
            <span className="tabular-nums text-muted-foreground">· {pick.matchup}</span>
          )}
        </h2>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Your odds
            </span>
            <input
              value={odds}
              onChange={(e) => setOdds(e.target.value.replace(/[^0-9+-]/g, ""))}
              inputMode="numeric"
              className={`mt-1.5 ${inputCls}`}
            />
          </label>
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Your stake ($)
            </span>
            <input
              value={stake}
              onChange={(e) => setStake(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="decimal"
              className={`mt-1.5 ${inputCls} ${tilted ? "border-destructive/60" : ""}`}
            />
          </label>
        </div>

        {tilted && (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-[11px] font-semibold leading-relaxed text-destructive">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Whoa — that's {Math.round(stakeN / Math.max(1, recommended))}× your suggested size.
            Chasing is how bankrolls die. Tails never bets scared, and never bets desperate.
          </p>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          {bank > 0 ? (
            <>
              Suggested for you:{" "}
              <span className="font-bold text-primary">{usd(recommended)}</span> — about 1.5% of
              your {usd(bank)} bankroll. Steady sizing beats hero bets.
            </>
          ) : (
            <>
              Add your bankroll on your Profile for an exact suggestion. Until then,{" "}
              <span className="font-bold text-primary">$10</span> is a calm starter.
            </>
          )}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-secondary/50 p-2.5">
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              To win
            </div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-primary">
              {payout > 0 ? usd(Math.max(0, payout - stakeN)) : "—"}
            </div>
          </div>
          <div className="rounded-xl bg-secondary/50 p-2.5">
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              Total return
            </div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-foreground">
              {payout > 0 ? usd(payout) : "—"}
            </div>
          </div>
        </div>

        {coolingOff ? (
          <div className="mt-4 rounded-xl border border-border/60 bg-secondary/30 p-3.5 text-center">
            <p className="text-xs font-bold text-foreground">Cool-Off Mode is on</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              You're taking a break — bet logging is paused. Turn it off in Profile → Betting
              Preferences when you're ready.
            </p>
          </div>
        ) : (
          <button
            onClick={log}
            disabled={logged || logging || stakeN <= 0 || dec === 0}
            className={`mt-4 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition disabled:opacity-70 ${
              logged
                ? "bg-primary text-primary-foreground"
                : logging
                  ? "ai-border text-primary"
                  : "bg-primary text-primary-foreground shadow-glow-primary hover:brightness-110"
            }`}
          >
            {logged ? (
              <>
                <Check className="h-3.5 w-3.5" /> Logged to your tracker
              </>
            ) : logging ? (
              <>
                <Bot className="h-3.5 w-3.5 animate-pulse" /> Tails is logging your slip…
              </>
            ) : (
              "Log This Bet"
            )}
          </button>
        )}
        <p className="mt-2 text-center text-[10px] text-muted-foreground/70">
          Saved on this device. Tails never places bets for you.
        </p>
      </div>
    </div>,
    document.body,
  );
}
