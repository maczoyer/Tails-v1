import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Bot, Check, Loader2, ShieldCheck, Vault } from "lucide-react";
import { useEffect, useState } from "react";
import { FaqSection } from "@/components/FaqSection";
import { usePro } from "@/components/Pro";
import { useUser } from "@/components/User";
import { createCheckoutSession, redeemCompPro } from "@/lib/stripe.functions";
import { vaultIntro } from "@/data/vault";

const perks = [
  {
    title: "Pro-Exclusive Straight Bets",
    desc: "Daily high-confidence selections and multi-game bets built by Tails, an elite AI system engineered through rigorous, repeated testing to find winning edges so you don't have to do the heavy lifting.",
  },
  {
    title: "The $20 to $10,000 Challenge",
    desc: "Step inside our signature compounding journey: the bot generates one target parlay every active day and scales $20 toward $10,000 in the open.",
  },
  {
    title: "Personal Bankroll Dashboard",
    desc: "Leave manual spreadsheets behind. Tails tracks your ledger, calculates suggested bet sizes automatically, and monitors your growth in real time.",
  },
  {
    title: "Live Bot Transparency",
    desc: "Watch Tails operate in the open with a fully verified public betting ledger and real-time win-loss tracking.",
  },
  {
    title: "The Learning & Strategy Hub",
    desc: "Master the mechanics of smart betting from the ground up inside the Pro Vault.",
  },
];

type Coupon = null | "free" | "new" | "bad";

export const Route = createFileRoute("/pro")({
  validateSearch: (search: Record<string, unknown>): { checkout?: string } =>
    typeof search["checkout"] === "string" ? { checkout: search["checkout"] } : {},
  head: () => ({
    meta: [
      { title: "Tails Pro Model — Every Pick, The Challenge" },
      {
        name: "description",
        content:
          "Upgrade to Tails Pro for every pick the bot makes, the $20 to $10,000 Challenge, the Pro Vault education library, and your full bankroll dashboard. $19.99/mo or $149.99/yr.",
      },
      { property: "og:title", content: "Tails Pro Model — Every Pick, The Challenge" },
      {
        property: "og:description",
        content:
          "Every pick, the $20 to $10,000 Challenge, and the Pro Vault. $19.99/mo or $149.99/yr.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/pro" }],
  }),
  component: ProPage,
});

function ProPage() {
  const { isPro, activatePro, refreshPro } = usePro();
  const { isSignedIn, openAuth } = useUser();
  const { checkout } = Route.useSearch();
  const startCheckout = useServerFn(createCheckoutSession);
  const redeemComp = useServerFn(redeemCompPro);
  const [period, setPeriod] = useState<"monthly" | "annual">("annual");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon>(null);
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Returning from Stripe: the webhook can take a few seconds, so keep
  // re-checking the account until Pro flips on.
  useEffect(() => {
    if (checkout !== "success") return;
    let tries = 0;
    const t = setInterval(() => {
      refreshPro();
      if (++tries >= 10) clearInterval(t);
    }, 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout]);

  const apply = () => {
    const c = code.trim().toUpperCase();
    if (!c) return setCoupon(null);
    setCoupon(c === "TAILSNEVERFAILS1" ? "free" : c === "TAILSNEWMEMBER" ? "new" : "bad");
  };

  // Free codes activate instantly with no charge — verified and recorded
  // server-side so the account itself holds the entitlement; everything else
  // goes through Stripe Checkout with the price ID for the selected plan.
  const startPro = async () => {
    if (!isSignedIn) return openAuth();
    if (coupon === "free") {
      setBusy(true);
      setCheckoutError("");
      try {
        await redeemComp({ data: { code: code.trim().toUpperCase() } });
        activatePro();
      } catch {
        setCheckoutError("That code couldn't be activated — please try again in a moment.");
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    setCheckoutError("");
    try {
      const { url } = await startCheckout({
        data: { plan: period === "monthly" ? "monthly" : "yearly" },
      });
      window.location.href = url;
    } catch {
      setBusy(false);
      setCheckoutError("Checkout couldn't start — please try again in a moment.");
    }
  };

  const price =
    coupon === "free" ? "$0" : coupon === "new" ? "$9.99" : period === "monthly" ? "$19.99" : "$149.99";
  const cadence =
    coupon === "free" ? "forever" : coupon === "new" ? "/mo for 2 months" : period === "monthly" ? "/mo" : "/yr";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="text-center">
        <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          SECURE STRIPE CHECKOUT
        </span>
        <h1 className="mt-4 flex items-center justify-center gap-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          <Bot className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" />
          Tails Pro Model
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Unlock the full autonomous model and every high-EV pick the second it drops.
        </p>
      </div>

      {checkout === "success" && !isPro && (
        <div className="glass mt-4 flex items-center gap-2.5 rounded-2xl border-primary/30 px-4 py-3 text-xs font-bold text-primary">
          <Loader2 className="h-4 w-4 animate-spin" />
          Payment received — activating Pro on your account…
        </div>
      )}
      {checkout === "canceled" && !isPro && (
        <div className="glass mt-4 rounded-2xl px-4 py-3 text-center text-xs font-semibold text-muted-foreground">
          Checkout canceled — you weren't charged.
        </div>
      )}

      {/* Checkout card — billing toggle/pricing first, then unlocks, then the code box */}
      <div className="glass mt-8 rounded-3xl p-5 sm:p-7">
        {isPro ? (
          <>
            <h2 className="text-sm font-bold tracking-tight text-foreground">
              Everything Pro unlocks
            </h2>
            <ul className="mt-4 space-y-3.5">
              {perks.map((p) => (
                <li key={p.title} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Check className="h-3 w-3" />
                  </span>
                  <div>
                    <div className="text-xs font-bold">{p.title}</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{p.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col items-center gap-2 border-t border-border/60 pt-6 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 text-primary">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <div className="text-sm font-extrabold tracking-tight text-primary">PRO IS ACTIVE</div>
              <p className="text-xs text-muted-foreground">
                Every pick and the Challenge are unlocked on this device.
              </p>
            </div>
          </>
        ) : (
          <>
            {/* 1. Billing toggle + pricing */}
            <div className="grid grid-cols-2 gap-1 rounded-full border border-border bg-secondary/40 p-1">
              {(["monthly", "annual"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`relative rounded-full px-3 py-2 text-xs font-bold transition ${
                    period === p
                      ? "bg-primary text-primary-foreground shadow-glow-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p === "monthly" ? "Monthly" : "Annual"}
                  {p === "annual" && (
                    <span className="absolute -top-2 right-1 rounded-full border border-border bg-background px-1.5 py-0.5 text-[8px] font-extrabold text-foreground">
                      SAVE 37%
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-baseline justify-center gap-2">
              <span className="text-4xl font-extrabold tabular-nums tracking-tight">{price}</span>
              <span className="text-sm text-muted-foreground">{cadence}</span>
            </div>
            {period === "annual" && !coupon && (
              <p className="mt-1.5 text-center text-[11px] font-semibold text-muted-foreground">
                Just <span className="font-bold text-primary">$12.50/mo</span> effective — billed
                once at $149.99/yr.
              </p>
            )}
            {coupon === "new" && (
              <p className="mt-1.5 flex items-center justify-center gap-1 text-xs font-bold text-primary">
                <BadgeCheck className="h-3.5 w-3.5" /> New member price locked: $9.99/mo for your
                first 2 months.
              </p>
            )}
            {coupon === "free" && (
              <p className="mt-1.5 flex items-center justify-center gap-1 text-xs font-bold text-primary">
                <BadgeCheck className="h-3.5 w-3.5" /> Code accepted: Pro is free forever.
              </p>
            )}

            {/* 2. Everything Pro unlocks */}
            <h2 className="mt-6 border-t border-border/60 pt-6 text-sm font-bold tracking-tight text-foreground">
              Everything Pro unlocks
            </h2>
            <ul className="mt-4 space-y-3.5">
              {perks.map((p) => (
                <li key={p.title} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Check className="h-3 w-3" />
                  </span>
                  <div>
                    <div className="text-xs font-bold">{p.title}</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{p.desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            {/* 3. Discount code box + CTA */}
            <div className="mt-6 border-t border-border/60 pt-6">
              <div className="mx-auto flex max-w-[240px] gap-1.5">
                <input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCoupon(null);
                  }}
                  placeholder="Discount code"
                  className="w-full rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider outline-none transition focus:border-primary/50"
                />
                <button
                  onClick={apply}
                  className="shrink-0 rounded-lg border border-primary/30 bg-primary/10 px-3 text-[11px] font-bold text-primary transition hover:bg-primary/20"
                >
                  Apply
                </button>
              </div>
              {coupon === "bad" && (
                <p className="mt-1.5 text-center text-[11px] font-semibold text-destructive">
                  That code isn't valid.
                </p>
              )}

              <button
                onClick={() => void startPro()}
                disabled={busy}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy
                  ? "Opening secure checkout…"
                  : coupon === "free"
                    ? "Activate Pro — Free"
                    : `Start Pro — ${price}${cadence.startsWith("/") ? cadence : ""}`}
              </button>
              {coupon === "new" && (
                <p className="mt-2 text-center text-[10px] text-muted-foreground">
                  Enter the code again on the Stripe checkout page to apply it.
                </p>
              )}
              {checkoutError && (
                <p className="mt-2 text-center text-[11px] font-semibold text-destructive">
                  {checkoutError}
                </p>
              )}
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Instant activation · Cancel anytime in one click via billing settings.
              </p>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-muted-foreground/80">
                By subscribing, you agree to our{" "}
                <Link to="/terms" className="underline hover:text-foreground">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/privacy" className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </>
        )}
      </div>

      {/* Pro Vault manifesto — as written, straight from the founder */}
      <section className="glass mt-4 rounded-3xl border-primary/20 p-5 sm:p-7">
        <span className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-primary">
          <Vault className="h-3.5 w-3.5" />
          PRO VAULT
        </span>
        <h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
          The Pro Vault: The Science of Profit
        </h2>
        <div className="mt-3 space-y-3">
          {vaultIntro.map((p, i) => (
            <p
              key={i}
              className={`text-[13px] leading-relaxed ${i === vaultIntro.length - 1 ? "font-bold text-foreground" : "text-muted-foreground"}`}
            >
              {p}
            </p>
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-border/60 bg-secondary/30 p-3.5 text-[11px] leading-relaxed text-muted-foreground">
          Disclaimer: sports betting involves real risk. The model finds value, not certainties —
          never stake money you can't afford to lose.
        </p>
        <Link
          to="/learn"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition hover:bg-primary/20"
        >
          Read the full manifesto & glossary in Learn →
        </Link>
      </section>

      <FaqSection />
    </main>
  );
}
