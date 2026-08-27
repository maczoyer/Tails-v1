import { toPng } from "html-to-image";
import { Download, Loader2, PartyPopper, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo, LadderIcon } from "@/components/Logo";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Lightweight CSS confetti — pieces inherit the live accent via var(--primary).
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.4,
        size: 5 + Math.random() * 6,
        round: i % 3 === 0,
        drift: (Math.random() - 0.5) * 120,
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece absolute -top-3"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.5,
              borderRadius: p.round ? "50%" : 2,
              background: i % 2 ? "hsl(var(--primary))" : "hsl(var(--foreground))",
              opacity: 0.9,
              animation: `confetti-fall ${p.dur}s ease-in ${p.delay}s forwards`,
              "--drift": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

// Shareable celebration card for cash-outs and completed runs. Every color
// resolves from live CSS tokens, so the PNG matches the member's theme+accent.
export function ChallengeCelebration({
  open,
  onClose,
  name,
  start,
  amount,
  goal,
  cashedOut,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  start: number;
  amount: number;
  goal: number;
  cashedOut: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const level = useMemo(() => {
    const rungs = [20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10000];
    return Math.max(1, rungs.filter((r) => amount >= r).length);
  }, [amount]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;
  const profit = amount - start;

  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = "tails-ladder-challenge.png";
      a.click();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-in fade-in bg-background/85 backdrop-blur-md" onClick={onClose} />
      <div className="relative max-h-[90dvh] w-full max-w-sm animate-in zoom-in-95 fade-in overflow-y-auto">
        <div className="relative">
          <Confetti />
          {/* The card itself — this node is what gets exported */}
          <div
            ref={ref}
            className="glass relative overflow-hidden rounded-3xl border border-primary/30 p-5 shadow-glow-primary light:shadow-none"
          >
            <div className="flex items-center justify-between gap-3">
              <Logo className="h-3.5 w-auto text-foreground" />
              <span className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[9px] font-extrabold tracking-widest text-primary">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/20">
                  <LadderIcon className="h-2.5 w-2.5" />
                </span>
                THE LADDER CHALLENGE
              </span>
            </div>

            <div className="mt-5 flex items-center gap-2 text-[10px] font-bold tracking-widest text-muted-foreground">
              <PartyPopper className="h-3.5 w-3.5 text-primary" />
              {cashedOut ? "CASHED OUT — WELL PLAYED" : "CHALLENGE COMPLETE"}
            </div>
            <div className="mt-1 text-lg font-extrabold tracking-tight">{name || "Tails Member"}</div>
            <div className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight text-primary">
              +{usd(Math.max(0, profit))}
            </div>
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground">
              PROFIT · FINISHED AT {usd(amount)}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-border/60 bg-secondary/40 p-3 text-center">
                <div className="text-xl font-extrabold tabular-nums text-foreground">Lv {level}</div>
                <div className="mt-0.5 text-[9px] font-bold tracking-widest text-muted-foreground">
                  LEVEL REACHED
                </div>
              </div>
              <div className="rounded-2xl border border-border/60 bg-secondary/40 p-3 text-center">
                <div className="text-xl font-extrabold tabular-nums text-foreground">{usd(start)}</div>
                <div className="mt-0.5 text-[9px] font-bold tracking-widest text-muted-foreground">
                  STARTED STAKE
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
              {cashedOut
                ? `Started at ${usd(start)} and walked away at ${usd(amount)} — a disciplined exit from the $20 to ${usd(goal)} compounding challenge.`
                : `Compounded ${usd(start)} all the way to ${usd(amount)} and completed the Ladder Challenge.`}
            </p>

            <div className="mt-4 border-t border-border/50 pt-3 text-center text-[9px] font-extrabold tracking-[0.3em] text-muted-foreground">
              TAILING WITH TAILS.AI
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            onClick={() => void download()}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Save Flex Card
          </button>
          <button
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-full border border-border bg-secondary/60 px-4 py-2.5 text-xs font-bold text-foreground transition hover:bg-secondary"
          >
            <X className="h-3.5 w-3.5" /> Close
          </button>
        </div>
      </div>
    </div>
  );
}
