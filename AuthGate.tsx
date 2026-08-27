import { useState } from "react";
import { Logo } from "@/components/Logo";
import { useUser } from "@/components/User";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

const inputCls =
  "w-full rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-semibold text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/50";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.29a12 12 0 0 0 0 10.76l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.98 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.86-3.08.41-1.09-.47-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.41C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8.98-.2 1.92-.86 3.24-.77 1.58.13 2.77.75 3.55 1.9-3.27 1.96-2.5 6.27.53 7.5-.6 1.57-1.37 3.13-2.4 4.54ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
}

// Failed-sign-in lockout: 5 misses buys a 10-minute cool-down (device-local).
const FAIL_KEY = "tails-auth-lock";
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60 * 1000;

function readLock(): { count: number; until: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(FAIL_KEY) ?? "{}");
    return { count: Number(raw.count) || 0, until: Number(raw.until) || 0 };
  } catch {
    return { count: 0, until: 0 };
  }
}

// Immediate sign-in / sign-up prompt backed by real accounts with email
// verification, duplicate-email blocking, and Google/Apple social sign-in.
export function AuthGate() {
  const { authOpen, dismissAuth } = useUser();
  const [mode, setMode] = useState<"up" | "in">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);

  if (!authOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    // Lockout gate: refuse before any network call while locked.
    const lock = readLock();
    if (lock.until > Date.now()) {
      setLockedUntil(lock.until);
      setErr(
        `Too many failed sign-in attempts. This device is locked — try again in ${Math.ceil((lock.until - Date.now()) / 60000)} min.`,
      );
      return;
    }
    const em = email.trim().toLowerCase();
    if (!em.includes("@")) {
      setErr("Enter a valid email address.");
      return;
    }
    if (pass.length < 6) {
      setErr("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({
          email: em,
          password: pass,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          setErr(
            /already|registered|exists/i.test(error.message)
              ? "An account is already made with this email address."
              : /security purposes|rate limit|too many|after \d+ seconds/i.test(error.message)
                ? "Too many attempts — please wait about a minute and try again."
                : error.message,
          );
          return;
        }
        // Already-registered emails come back as a user with zero identities.
        if (data.user && (data.user.identities?.length ?? 0) === 0) {
          setErr("An account is already made with this email address.");
          return;
        }
        setSentTo(em);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password: pass });
        if (error) {
          // Count the miss; 5 in a row locks this device for 10 minutes.
          const cur = readLock();
          const count = cur.count + 1;
          const until = count >= MAX_FAILS ? Date.now() + LOCK_MS : 0;
          localStorage.setItem(FAIL_KEY, JSON.stringify({ count, until }));
          if (until > 0) {
            setLockedUntil(until);
            setErr("Too many failed sign-in attempts. This device is locked for 10 minutes.");
          } else {
            setErr(
              /email not confirmed/i.test(error.message)
                ? "Please verify your email first — we sent you a confirmation link."
                : `Invalid email or password. ${MAX_FAILS - count} attempt${MAX_FAILS - count === 1 ? "" : "s"} left before a 10-minute lock.`,
            );
          }
        } else {
          localStorage.removeItem(FAIL_KEY);
        }
        // On success the auth listener signs the user in and closes this modal.
      }
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "apple") => {
    setErr("");
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setErr("Social sign-in didn't complete. Try email instead.");
      setBusy(false);
    }
    // Otherwise the browser redirects to the provider and returns signed in.
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-in fade-in bg-background/80 backdrop-blur-md" />
      <div className="glass relative max-h-[90dvh] w-full max-w-sm animate-in zoom-in-95 fade-in overflow-y-auto rounded-3xl p-5 duration-200 sm:p-8">
        <Logo className="h-4 w-auto text-foreground" />

        {sentTo ? (
          <>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight">Check your inbox</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              We sent a verification link to{" "}
              <span className="font-bold text-foreground">{sentTo}</span>. Click it to activate
              your account — then come back and sign in.
            </p>
            <button
              onClick={() => {
                setSentTo("");
                setMode("in");
              }}
              className="mt-5 w-full rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
            >
              Back to Sign In
            </button>
          </>
        ) : (
          <>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight">
              {mode === "up" ? "Create your free account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {mode === "up"
                ? "Put the AI to work: automated edge tracking, smart bankroll management, and a model executing in real time."
                : "Sign in to pick up right where you left off — your bankroll, picks, and the model are already running."}
            </p>

            {/* Social onboarding */}
            <div className="mt-4 space-y-2">
              <button
                onClick={() => void social("google")}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-foreground py-2.5 text-xs font-bold text-background transition hover:opacity-90 disabled:opacity-60"
              >
                <GoogleIcon />
                {mode === "up" ? "Sign up with Google" : "Sign in with Google"}
              </button>
              <button
                onClick={() => void social("apple")}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-border bg-secondary/60 py-2.5 text-xs font-bold text-foreground transition hover:bg-secondary disabled:opacity-60"
              >
                <AppleIcon />
                {mode === "up" ? "Sign up with Apple" : "Sign in with Apple"}
              </button>
            </div>

            <div className="mt-4 flex items-center gap-3 text-[10px] font-bold tracking-widest text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              OR WITH EMAIL
              <span className="h-px flex-1 bg-border" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-border bg-secondary/40 p-1">
              {(["up", "in"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setErr("");
                  }}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    mode === m
                      ? "bg-primary text-primary-foreground shadow-glow-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m === "up" ? "Sign Up" : "Sign In"}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void submit(e)} className="mt-4 space-y-2.5">
              {mode === "up" && (
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Display name"
                  maxLength={24}
                  className={inputCls}
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className={inputCls}
              />
              <input
                type="password"
                required
                minLength={6}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="Password (6+ characters)"
                className={inputCls}
              />
              {err && <p className="text-[11px] font-semibold text-destructive">{err}</p>}
              <button
                type="submit"
                disabled={busy || lockedUntil > Date.now()}
                className="w-full rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? "One moment…" : mode === "up" ? "Create Account" : "Sign In"}
              </button>
            </form>

            <button
              onClick={dismissAuth}
              className="mt-3.5 w-full text-center text-[11px] font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Continue as guest
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Persistent, professional indicator for guests who bypassed the prompt.
export function GuestBanner() {
  const { isSignedIn, authDismissed, authOpen, openAuth } = useUser();
  if (isSignedIn || !authDismissed || authOpen) return null;
  // In-flow (never sticky): it sits directly under the header and scrolls
  // away naturally, so it can never glitch, clip, or hide behind the header.
  return (
    <div className="border-b border-border/50 bg-secondary/30 px-4 py-2">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-[11px]">
        <span className="min-w-0 text-muted-foreground">
          Browsing as a guest — sign in to save your progress.
        </span>
        <button
          onClick={openAuth}
          className="shrink-0 rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
        >
          Sign in
        </button>
      </div>
    </div>
  );
}
