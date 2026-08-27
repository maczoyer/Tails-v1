import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  Coffee,
  CreditCard,
  Gem,
  LogOut,
  Moon,
  Palette,
  PiggyBank,
  Settings2,
  ShieldAlert,
  Sun,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { usePro } from "@/components/Pro";
import { BetManager } from "@/components/profile/BetManager";
import { SecurityCard } from "@/components/profile/SecurityCard";
import { ACCENTS, useTheme } from "@/components/Theme";
import { useUser } from "@/components/User";
import { createBillingPortalSession } from "@/lib/stripe.functions";

const inputCls =
  "mt-1.5 w-full rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-bold tabular-nums outline-none transition focus:border-primary/50";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — Tails.ai" },
      {
        name: "description",
        content:
          "Manage your account, bankroll, betting preferences, billing, and the look of Tails — accent colors and dark or light mode.",
      },
      { property: "og:title", content: "Your Profile — Tails.ai" },
      {
        property: "og:description",
        content: "Your account, your bankroll, your look. Customize the Tails experience.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/profile" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const { theme, toggleTheme, accent, setAccent } = useTheme();
  const { isPro } = usePro();
  const openPortal = useServerFn(createBillingPortalSession);
  const [portalBusy, setPortalBusy] = useState(false);

  // Sends the member to their real Stripe customer portal (cancel, cards, invoices).
  const manageBilling = async () => {
    setPortalBusy(true);
    try {
      const { url } = await openPortal({});
      window.location.href = url;
    } catch {
      setPortalBusy(false);
    }
  };
  const {
    displayName,
    setDisplayName,
    start,
    setStart,
    current,
    hasBankroll,
    email,
    isSignedIn,
    openAuth,
    signOut,
    deleteAccount,
  } = useUser();

  const startN = Number(start) || 0;
  const currentN = Number(current) || 0;
  const myProfit = currentN - startN;

  const [oddsFormat, setOddsFormat] = useState<"american" | "decimal">("american");
  const [unitSize, setUnitSize] = useState("10");
  const [cooloff, setCooloff] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);

  // Display name is edited locally and only committed when the user confirms.
  const [nameInput, setNameInput] = useState(displayName);
  const [nameSaved, setNameSaved] = useState(false);
  const nameChanged = nameInput.trim() !== displayName.trim();

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  useEffect(() => {
    if (localStorage.getItem("tails-odds-format") === "decimal") setOddsFormat("decimal");
    const u = localStorage.getItem("tails-unit-size");
    if (u) setUnitSize(u);
    if (localStorage.getItem("tails-cooloff") === "1") setCooloff(true);
  }, []);

  const saveDisplayName = () => {
    const next = nameInput.trim().slice(0, 24);
    setNameInput(next);
    setDisplayName(next);
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2000);
  };

  const toggleCooloff = () => {
    const next = !cooloff;
    setCooloff(next);
    localStorage.setItem("tails-cooloff", next ? "1" : "0");
  };

  const pickFormat = (f: "american" | "decimal") => {
    setOddsFormat(f);
    localStorage.setItem("tails-odds-format", f);
  };

  const handleSignOut = () => {
    signOut();
    navigate({ to: "/" });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Your Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isSignedIn ? `Signed in as ${email}.` : "Browsing as a guest."}
        </p>
      </div>

      {/* Member badges — instant account status at a glance */}
      {isSignedIn && (
        <div className="mb-6 flex flex-wrap gap-2">
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-widest text-primary">
            <BadgeCheck className="h-3 w-3" />
            VERIFIED MEMBER
          </span>
          {isPro && (
            <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-widest text-primary">
              <Gem className="h-3 w-3" />
              PRO ACTIVE
            </span>
          )}
          {hasBankroll && (
            <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-widest text-primary">
              <PiggyBank className="h-3 w-3" />
              BANKROLL LIVE
            </span>
          )}
        </div>
      )}

      {/* My bankroll — account feature, signed-in only */}
      {isSignedIn && (
        <section className="glass rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold tracking-tight">My Bankroll</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Add what you started with — Tails does the rest. Your current bankroll calculates
            itself from your starting amount plus the settled results of the picks you've
            tailed. Tails' own bankroll lives on the{" "}
            {hasBankroll ? (
              <Link to="/tails" className="font-bold text-primary hover:underline">
                Tails page
              </Link>
            ) : (
              "Tails page (it appears in your menu once you start)"
            )}
            .
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                I started with
              </span>
              <input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="1000"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className={inputCls}
              />
            </label>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                I have now (auto)
              </span>
              <div className="mt-1.5 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-bold tabular-nums text-foreground">
                {usd(currentN)}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                My profit (auto)
              </span>
              <div
                className={`mt-1.5 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-bold tabular-nums ${
                  startN === 0
                    ? "text-muted-foreground"
                    : myProfit >= 0
                      ? "text-primary"
                      : "text-destructive"
                }`}
              >
                {startN === 0
                  ? "—"
                  : `${myProfit >= 0 ? "+" : "−"}${usd(Math.abs(myProfit))}`}
              </div>
            </div>
          </div>

          {/* Tailed bets drive the automatic math above */}
          <BetManager />
        </section>
      )}

      {/* Appearance: theme + accent — available to everyone */}
      <section className="glass mt-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold tracking-tight">Appearance</h2>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold">Theme</div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {theme === "dark" ? "Midnight (default)" : "Parchment"}
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="glass flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition hover:text-primary"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Parchment" : "Midnight"}
          </button>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold">Accent Color</div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Recolors buttons, glows, surfaces, and highlights across the app.
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAccent(a.id)}
                aria-label={`${a.label} accent`}
                title={a.label}
                className={`h-9 w-9 rounded-full transition-all ${
                  accent === a.id
                    ? "scale-110 ring-2 ring-foreground/70 ring-offset-2 ring-offset-background"
                    : "opacity-70 hover:scale-105 hover:opacity-100"
                }`}
                style={{ backgroundColor: a.hex }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Betting preferences — available to everyone */}
      <section className="glass mt-4 rounded-2xl p-5 sm:p-6">
        <h3 className="text-sm font-bold tracking-tight">Betting Preferences</h3>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold">Odds Format</div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              American (-125) or Decimal (1.80).
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-border bg-secondary/40 p-1">
            {(["american", "decimal"] as const).map((f) => (
              <button
                key={f}
                onClick={() => pickFormat(f)}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold capitalize transition ${
                  oddsFormat === f
                    ? "bg-primary text-primary-foreground shadow-glow-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold">Default Unit Size</div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Your standard bet — used for suggestions.
            </p>
          </div>
          <label className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-muted-foreground">$</span>
            <input
              value={unitSize}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9.]/g, "");
                setUnitSize(v);
                localStorage.setItem("tails-unit-size", v);
              }}
              inputMode="decimal"
              className="w-24 rounded-xl border border-border bg-secondary/40 px-3.5 py-2 text-sm font-bold tabular-nums outline-none transition focus:border-primary/50"
            />
          </label>
        </div>

        {/* Responsible play: a self-imposed pause that blocks bet logging */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/20 p-3.5">
          <div className="flex items-start gap-2.5">
            <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <div className="text-xs font-bold">Cool-Off Mode</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                Take a break from betting. While on, Tail It bet logging is paused — the
                model keeps working, you just watch. Need more help? Call{" "}
                <span className="font-bold text-foreground">1-800-GAMBLER</span>.
              </p>
            </div>
          </div>
          <button
            onClick={toggleCooloff}
            role="switch"
            aria-checked={cooloff}
            className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-bold transition ${
              cooloff
                ? "bg-primary text-primary-foreground shadow-glow-primary"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            {cooloff ? "On — taking a break" : "Off"}
          </button>
        </div>
      </section>

      {/* Guests: account features stay locked until they sign up or in */}
      {!isSignedIn && (
        <section className="glass mt-4 rounded-2xl p-5 text-center sm:p-6">
          <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">
            Account features — bankroll tracking, account info, billing, and sign-out — are
            limited until you sign up or sign in.
          </p>
          <button
            onClick={openAuth}
            className="mt-3 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
          >
            Sign in / Create account
          </button>
        </section>
      )}

      {isSignedIn && (
        <>
          {/* More Settings */}
          <div className="mt-8 mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" />
            <h2 className="text-lg font-extrabold tracking-tight">More Settings</h2>
          </div>

          {/* Account info — email and password stacked vertically */}
          <section className="glass rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <UserRound className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold tracking-tight">Account Info</h3>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Display name
                </span>
                <div className="mt-1.5 flex gap-2">
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && nameChanged) saveDisplayName();
                    }}
                    placeholder="What should Tails call you?"
                    maxLength={24}
                    className={inputCls}
                  />
                  {nameChanged && (
                    <button
                      type="button"
                      onClick={saveDisplayName}
                      className="shrink-0 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
                    >
                      Save
                    </button>
                  )}
                  {nameSaved && (
                    <span className="flex shrink-0 items-center text-xs font-bold text-primary">
                      Saved
                    </span>
                  )}
                </div>
              </label>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Email
                </span>
                <div className="mt-1.5 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs font-semibold text-muted-foreground">
                  {email}
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Password
                </span>
                <div className="mt-1.5 flex items-center justify-between rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs font-semibold text-muted-foreground">
                  <span>••••••••</span>
                  <span className="text-[10px] font-bold text-primary">Managed at sign-in</span>
                </div>
              </div>
            </div>
          </section>

          {/* Email + password changes with verification notes */}
          <div className="mt-4">
            <SecurityCard />
          </div>

          {/* Billing */}
          <section className="glass mt-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold tracking-tight">Billing</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isPro ? "Pro is active on this account." : "You're on the free plan."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => void manageBilling()}
                disabled={portalBusy}
                className="glass rounded-full px-4 py-2 text-[11px] font-bold transition hover:text-primary disabled:opacity-50"
              >
                {portalBusy ? "Opening portal…" : "Manage in Stripe Customer Portal"}
              </button>
              <a
                href="mailto:support@tails.ai?subject=Refund%20request"
                className="glass rounded-full px-4 py-2 text-[11px] font-bold transition hover:text-primary"
              >
                Refund Support
              </a>
            </div>
          </section>

          {/* Danger zone — delete stays visible but faded while Pro is active */}
          <section className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-destructive" />
              <h3 className="text-sm font-bold tracking-tight text-destructive">Danger Zone</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Permanently deletes your account and erases your bankroll, settings, and sign-in.
              This cannot be undone.
            </p>
            {isPro && (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                You have an active Pro subscription — cancel it first in the{" "}
                <button
                  type="button"
                  onClick={() => void manageBilling()}
                  disabled={portalBusy}
                  className="font-bold text-primary hover:underline disabled:opacity-50"
                >
                  Stripe Customer Portal
                </button>
                , then you can delete your account here.
              </p>
            )}
            {isPro ? (
              <button
                disabled
                title="Cancel your Pro subscription in Stripe first"
                className="mt-3 cursor-not-allowed rounded-full border border-destructive/40 px-4 py-2 text-xs font-bold text-destructive opacity-40"
              >
                Delete Account
              </button>
            ) : !deleteArmed ? (
              <button
                onClick={() => setDeleteArmed(true)}
                className="mt-3 rounded-full border border-destructive/40 px-4 py-2 text-xs font-bold text-destructive transition hover:bg-destructive/10"
              >
                Delete Account
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={deleteAccount}
                  className="rounded-full bg-destructive px-4 py-2 text-xs font-bold text-destructive-foreground transition hover:brightness-110"
                >
                  Yes, permanently delete everything
                </button>
                <button
                  onClick={() => setDeleteArmed(false)}
                  className="rounded-full border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground"
                >
                  Keep my account
                </button>
              </div>
            )}
          </section>

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            className="glass mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-foreground transition hover:text-primary"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </>
      )}
    </main>
  );
}
