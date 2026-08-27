import { Info, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useUser, type MyBet } from "@/components/User";
import { challengePick, freePick, parlays } from "@/data/mockData";

type Result = "won" | "lost" | "push" | "void";

const RESULT_STYLE: Record<Result, string> = {
  won: "bg-primary/15 text-primary hover:bg-primary/25",
  lost: "bg-destructive/15 text-destructive hover:bg-destructive/25",
  push: "bg-secondary text-muted-foreground hover:text-foreground",
  void: "bg-secondary text-muted-foreground hover:text-foreground",
};

// A void is a clean no-action: the stake refunds and the bet has zero impact
// on profit, win rate, or the record — as if it never happened.
const RESULT_NOTE: Record<Result, string> = {
  won: "Adds the full profit to your bankroll.",
  lost: "Subtracts the stake from your bankroll.",
  push: "Stake returned — your bankroll stays flat.",
  void: "No action — stake refunded, removed from your record.",
};

// Tails' original rationale for a pick, matched by name against today's model output.
function rationaleFor(name: string) {
  const all = [freePick, ...parlays.flatMap((t) => t.legs), ...challengePick.legs];
  const hit = all.find((p) => p.pickName.toLowerCase() === name.trim().toLowerCase());
  return hit?.rationale ?? null;
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 animate-in fade-in bg-background/70 backdrop-blur-sm"
      />
      <div className="glass relative w-full max-w-sm animate-in zoom-in-95 fade-in rounded-3xl p-6 duration-200">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}

// The user's tailed bets: settle with Won/Lost/Push/Void behind a permanent
// confirmation, and tap any bet to inspect Tails' original reasoning.
export function BetManager() {
  const { bets, settleBet } = useUser();
  const [pending, setPending] = useState<{ id: number; result: Result } | null>(null);
  const [inspect, setInspect] = useState<MyBet | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const inspectRationale = inspect ? rationaleFor(inspect.pick) : null;

  return (
    <div className="mt-5">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        My Tailed Bets
      </div>
      {bets.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Tail a pick from the Picks page and it'll show up here. When the game ends, mark the
          result and your bankroll updates itself.
        </p>
      ) : (
        <div className="mt-2 space-y-2">
          {[...bets].reverse().map((b) => {
            const live = !b.result && b.date === today;
            return (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-secondary/30 px-3.5 py-2.5"
              >
                <button
                  onClick={() => setInspect(b)}
                  className="min-w-0 text-left transition hover:opacity-80"
                  title="Inspect Tails' rationale"
                >
                  <div className="flex items-center gap-1.5 truncate text-xs font-bold text-foreground">
                    {b.pick}{" "}
                    <span className="tabular-nums font-semibold text-muted-foreground">{b.odds}</span>
                    <Info className="h-3 w-3 shrink-0 text-primary" />
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">
                    {b.date} · Stake ${b.stake}
                  </div>
                  {live && (
                    <div className="breathe mt-0.5 text-[10px] font-bold italic text-primary">
                      In Progress
                    </div>
                  )}
                </button>
                {b.result ? (
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      b.result === "won"
                        ? "bg-primary/15 text-primary"
                        : b.result === "lost"
                          ? "bg-destructive/15 text-destructive"
                          : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {b.result}
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(RESULT_STYLE) as Result[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setPending({ id: b.id, result: r })}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold capitalize transition ${RESULT_STYLE[r]}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Permanent-decision confirmation */}
      {pending && (
        <Modal onClose={() => setPending(null)}>
          <div className="text-[10px] font-bold tracking-widest text-destructive">
            PERMANENT DECISION
          </div>
          <h3 className="mt-1 text-base font-extrabold tracking-tight capitalize">
            Mark as {pending.result}?
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {RESULT_NOTE[pending.result]} Settled results feed your automatic bankroll math and{" "}
            <span className="font-bold text-foreground">cannot be changed afterward</span>.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => {
                settleBet(pending.id, pending.result);
                setPending(null);
              }}
              className="flex-1 rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
            >
              Yes, lock it in
            </button>
            <button
              onClick={() => setPending(null)}
              className="flex-1 rounded-full border border-border py-2.5 text-xs font-bold text-muted-foreground transition hover:text-foreground"
            >
              Go back
            </button>
          </div>
        </Modal>
      )}

      {/* Tails' original rationale for this tail */}
      {inspect && (
        <Modal onClose={() => setInspect(null)}>
          <div className="text-[10px] font-bold tracking-widest text-primary">TAILS' RATIONALE</div>
          <h3 className="mt-1 text-base font-extrabold tracking-tight">
            {inspect.pick}{" "}
            <span className="tabular-nums text-muted-foreground">{inspect.odds}</span>
          </h3>
          {inspectRationale ? (
            <div className="mt-3 space-y-2.5 text-[11px] leading-relaxed text-muted-foreground">
              {inspectRationale.sharpDeVig && <p>· {inspectRationale.sharpDeVig}</p>}
              {inspectRationale.situational && <p>· {inspectRationale.situational}</p>}
              {inspectRationale.environmentalNote && <p>· {inspectRationale.environmentalNote}</p>}
              {inspectRationale.garbageTimeFilter && <p>· {inspectRationale.garbageTimeFilter}</p>}
            </div>
          ) : (
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              This tail came from a custom or older pick — the full 10-factor write-up for today's
              model picks lives in the Rationale Drawer on the Picks page.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
