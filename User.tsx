import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/account.functions";

// A bet the user tailed, logged on this device and settled to a result.
export interface MyBet {
  id: number;
  pick: string;
  matchup?: string;
  odds: string;
  stake: number;
  date: string;
  // Conservative grading: voids count as losses in the bankroll math.
  result?: "won" | "lost" | "push" | "void";
}

const toDecimal = (american: string) => {
  const n = Number(american.replace("+", ""));
  if (!n || Number.isNaN(n)) return 0;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
};

// Profit/loss of one settled bet. Pending, push, and void bets move nothing —
// a void is a clean no-action: the stake is refunded and the bet is excluded
// from profit, loss, win rate, and recordkeeping everywhere it's read.
const betPL = (b: MyBet) => {
  if (!b.result || b.result === "push" || b.result === "void") return 0;
  const dec = toDecimal(b.odds);
  if (dec === 0) return 0;
  return b.result === "won" ? b.stake * (dec - 1) : -b.stake;
};

// Profile, personal bankroll, tailed bets, and real account auth state.
interface UserState {
  displayName: string;
  setDisplayName: (v: string) => void;
  start: string;
  setStart: (v: string) => void;
  current: string;
  hasBankroll: boolean;
  isAdmin: boolean;
  email: string;
  isSignedIn: boolean;
  bets: MyBet[];
  logBet: (bet: MyBet) => void;
  settleBet: (id: number, result: "won" | "lost" | "push" | "void") => void;
  signOut: () => void;
  deleteAccount: () => void;
  authOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  authDismissed: boolean;
  dismissAuth: () => void;
}

const Ctx = createContext<UserState>({} as UserState);

export const useUser = () => useContext(Ctx);

export function UserProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [start, setStart] = useState("");
  const [bets, setBets] = useState<MyBet[]>([]);
  const [email, setEmail] = useState("");
  // Stays false until device-local state has been restored into React state;
  // the persist effect must never run before that or it wipes saved values.
  const [restored, setRestored] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authDismissed, setAuthDismissed] = useState(false);

  // Pull the cloud profile; on a brand-new account, push up whatever this
  // device already knows so nothing the guest entered is lost.
  const loadProfile = async (uid: string, em: string) => {
    setUserId(uid);
    setEmail(em);
    const { data } = await supabase
      .from("profiles")
      .select("display_name, start_bankroll")
      .eq("id", uid)
      .maybeSingle();
    if (data) {
      if (data.display_name) setDisplayName(data.display_name);
      const sb = Number(data.start_bankroll) || 0;
      if (sb > 0) setStart(String(sb));
    } else {
      await supabase.from("profiles").upsert({
        id: uid,
        display_name: localStorage.getItem("tails-display-name") ?? "",
        start_bankroll: Number(localStorage.getItem("tails-my-bankroll-start")) || 0,
      });
    }
  };

  // Boot: restore device-local state, then resolve the real auth session.
  useEffect(() => {
    setDisplayName(localStorage.getItem("tails-display-name") ?? "");
    setStart(localStorage.getItem("tails-my-bankroll-start") ?? "");
    try {
      const saved = JSON.parse(localStorage.getItem("tails-my-bets") ?? "[]");
      if (Array.isArray(saved)) setBets(saved);
    } catch {
      /* ignore bad data */
    }
    // Batched with the restores above, so the first render where
    // restored === true already carries the saved values.
    setRestored(true);

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (user) {
        void loadProfile(user.id, user.email ?? "");
      } else if (localStorage.getItem("tails-auth-dismissed") === "1") {
        setAuthDismissed(true);
      } else {
        setAuthOpen(true);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && user) {
        setAuthOpen(false);
        setAuthDismissed(false);
        localStorage.removeItem("tails-auth-dismissed");
        void loadProfile(user.id, user.email ?? "");
      }
      if (event === "SIGNED_OUT") {
        setUserId("");
        setEmail("");
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist locally, and mirror to the cloud profile when signed in.
  // Never runs before the boot restore has flushed — otherwise the initial
  // empty state would overwrite the saved name/bankroll on every load.
  useEffect(() => {
    if (!restored) return;
    localStorage.setItem("tails-display-name", displayName);
    localStorage.setItem("tails-my-bankroll-start", start);
    if (!userId) return;
    const t = setTimeout(() => {
      void supabase
        .from("profiles")
        .update({
          display_name: displayName,
          start_bankroll: Number(start) || 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .then(({ error }) => {
          if (error) console.error("Profile sync failed:", error.message);
        });
    }, 800);
    return () => clearTimeout(t);
  }, [displayName, start, userId, restored]);

  const persistBets = (next: MyBet[]) => {
    setBets(next);
    localStorage.setItem("tails-my-bets", JSON.stringify(next));
  };
  const logBet = (bet: MyBet) => persistBets([...bets, bet]);
  const settleBet = (id: number, result: "won" | "lost" | "push" | "void") =>
    persistBets(bets.map((b) => (b.id === id ? { ...b, result } : b)));

  // Current bankroll is fully automatic: starting amount + settled results.
  const startN = Number(start) || 0;
  const pl = bets.reduce((sum, b) => sum + betPL(b), 0);
  const current = String(Math.max(0, Math.round((startN + pl) * 100) / 100));

  const signOut = () => {
    void supabase.auth.signOut();
    setUserId("");
    setEmail("");
    // Instantly become a guest: banner shows, no re-prompt, no refresh needed.
    localStorage.setItem("tails-auth-dismissed", "1");
    setAuthDismissed(true);
    setAuthOpen(false);
  };

  const deleteAccount = () => {
    void deleteMyAccount({}).catch(() => {
      /* account may already be gone */
    });
    void supabase.auth.signOut();
    Object.keys(localStorage)
      .filter((k) => k.startsWith("tails-"))
      .forEach((k) => localStorage.removeItem(k));
    window.location.href = "/";
  };

  const dismissAuth = () => {
    localStorage.setItem("tails-auth-dismissed", "1");
    setAuthDismissed(true);
    setAuthOpen(false);
  };

  return (
    <Ctx.Provider
      value={{
        displayName,
        setDisplayName,
        start,
        setStart,
        current,
        hasBankroll: startN > 0,
        isAdmin: displayName.trim().toLowerCase() === "admin zac",
        email,
        isSignedIn: email.length > 0,
        bets,
        logBet,
        settleBet,
        signOut,
        deleteAccount,
        authOpen,
        openAuth: () => setAuthOpen(true),
        closeAuth: () => setAuthOpen(false),
        authDismissed,
        dismissAuth,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
