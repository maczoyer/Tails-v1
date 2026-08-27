import { Lock, LockOpen, Timer } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

// The exact theater copy for the simulated model pipeline.
const PHRASES = [
  "Scanning live Vegas line movement...",
  "Cross-referencing sharp money volume...",
  "Calculating localized weather and injury impacts...",
  "Isolating highest EV matchups...",
  "Finalizing 10-factor model confidence...",
];

// Tri-daily slate scans (Eastern Time): picks drop with a 1–2h tailing window.
// Matches the autonomous 3-wave cron: 9 AM, 3 PM, 6 PM ET.
const DROP_HOURS_ET = [9, 15, 18];

// Picks stay live for 2h after a scan drops, then the slate rests behind
// the countdown until the next scan — never a stale slate.
const WINDOW_MS = 2 * 60 * 60 * 1000;

function etNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
}

function drops() {
  const now = etNow();
  const todays = DROP_HOURS_ET.map((h) => {
    const d = new Date(now);
    d.setHours(h, 0, 0, 0);
    return d;
  });
  const current = [...todays].reverse().find((d) => d.getTime() <= now.getTime()) ?? null;
  let next = todays.find((d) => d.getTime() > now.getTime()) ?? null;
  if (!next) {
    next = new Date(now);
    next.setDate(next.getDate() + 1);
    next.setHours(DROP_HOURS_ET[0] ?? 9, 0, 0, 0);
  }
  return { now, current, next };
}

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
}

// Simulated processing ticker — pure client-side theater, zero API calls.
// Unmounts the moment the countdown hits zero and the slate is revealed.
function ProcessingTicker() {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const t = setInterval(() => {
      setShow(false);
      setTimeout(() => {
        setI((v) => (v + 1) % PHRASES.length);
        setShow(true);
      }, 250);
    }, 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <p
      aria-live="polite"
      className={`font-mono text-sm text-primary/60 transition-opacity duration-500 ease-in-out ${
        show ? "opacity-100" : "opacity-0"
      }`}
    >
      {PHRASES[i]}
    </p>
  );
}

// Shared live-window state so every feed (picks, odds, challenge) rests and
// reveals on the exact same tri-daily countdown.
export function useDropLive() {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const check = () => {
      const { now, current } = drops();
      setLive(current !== null && now.getTime() - current.getTime() < WINDOW_MS);
    };
    check();
    const t = setInterval(check, 1000);
    return () => clearInterval(t);
  }, []);
  return live;
}

// Hides the slate behind a countdown until the current tri-daily drop is live,
// then performs a one-time padlock reveal (persisted per drop on this device).
export function DropGate({ children }: { children: ReactNode }) {
  const [, tick] = useState(0);
  const [phase, setPhase] = useState<"check" | "locked" | "reveal" | "open">("check");

  const { now, current, next } = drops();
  const dropKey = current ? `${current.toDateString()}·${current.getHours()}` : null;
  const seen =
    dropKey !== null &&
    typeof localStorage !== "undefined" &&
    localStorage.getItem("tails-drop-unlocked") === dropKey;
  // Live only inside the tailing window; outside it the slate rests.
  const live = current !== null && now.getTime() - current.getTime() < WINDOW_MS;

  // 1s heartbeat so the countdown, window expiry, and reveal stay live.
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!live) {
      // Between scans (or before the first drop): rest behind the countdown.
      setPhase("locked");
      return;
    }
    if (seen) {
      setPhase("open");
      return;
    }
    // A drop is live and unseen — run the padlock-opening reveal once.
    setPhase("reveal");
    // Haptics only after the user has interacted — otherwise Chrome logs a blocked-call error.
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
    const t = setTimeout(() => {
      if (dropKey) localStorage.setItem("tails-drop-unlocked", dropKey);
      setPhase("open");
    }, 1600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, seen]);

  // The countdown chip lives inside the Free Daily Pick card header — the gate
  // itself no longer floats a timer above the layout.
  if (phase === "open") return <>{children}</>;

  if (phase === "locked") {
    return (
      <section className="glass flex flex-col items-center gap-4 rounded-3xl p-8 text-center sm:p-12">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary shadow-glow-primary">
          <Lock className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">The slate is resting</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Come back for the next model scan — it releases in
          </p>
        </div>
        <div className="text-4xl font-extrabold tabular-nums tracking-tight text-primary sm:text-5xl">
          {fmt(next.getTime() - now.getTime())}
        </div>
        <ProcessingTicker />
      </section>
    );
  }

  // "check" (SSR-safe placeholder) and "reveal" (padlock opening) states.
  return (
    <section className="ai-border flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl p-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary shadow-glow-primary">
        {phase === "reveal" ? (
          <LockOpen className="h-6 w-6 animate-pulse" />
        ) : (
          <Lock className="h-6 w-6 animate-pulse" />
        )}
      </span>
      <p className="font-mono text-sm text-primary/70">
        {phase === "reveal" ? "Padlock released — revealing the slate..." : "Syncing the model..."}
      </p>
    </section>
  );
}

// Compact live countdown to the next model scan (9 AM / 3 PM / 6 PM ET).
// Rendered inside the Free Daily Pick card header on every page that shows it.
export function NextScanChip() {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const { now, next } = drops();
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <Timer className="h-3 w-3 text-primary" />
      Next scan{" "}
      <span className="font-bold tabular-nums text-foreground">
        {fmt(next.getTime() - now.getTime())}
      </span>
    </span>
  );
}
