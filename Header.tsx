import { Link, useRouterState } from "@tanstack/react-router";
import { Moon, Sun, Terminal, User } from "lucide-react";
import { bankroll } from "@/data/mockData";
import { Logo } from "@/components/Logo";
import { usePro } from "@/components/Pro";
import { useTheme } from "@/components/Theme";
import { useUser } from "@/components/User";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      aria-label="Switch between dark and light mode"
      className="glass flex h-9 w-9 items-center justify-center rounded-full text-foreground transition hover:text-primary"
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

// Desktop: "PRO IS ACTIVE" sits directly left of the theme toggle.
function ProStatus() {
  const { isPro } = usePro();
  if (isPro) {
    return (
      <span className="hidden items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary lg:flex">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
        PRO IS ACTIVE
      </span>
    );
  }
  return (
    <Link
      to="/pro"
      className="hidden rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 lg:block"
    >
      Upgrade to Pro
    </Link>
  );
}

export function Header() {
  const { isPro } = usePro();
  const { hasBankroll, isAdmin } = useUser();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const tabs = [
    { label: "Bankroll", to: "/bankroll" },
    ...(hasBankroll ? [{ label: "Tails", to: "/tails" } as const] : []),
    { label: "Picks", to: "/" },
    { label: "Learn", to: "/learn" },
    { label: "Challenge", to: "/challenge" },
    { label: "Profile", to: "/profile" },
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-background/50 backdrop-blur-2xl">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand: official TAILS logo above the live status, vertically centered */}
        <Link to="/" className="flex min-w-0 flex-col items-start justify-center gap-2 self-stretch">
          <Logo className="h-4 w-auto text-foreground sm:h-5" />
          <span className="flex items-center gap-1.5 text-[9px] font-bold leading-none tracking-widest text-primary">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
            BOT ONLINE
          </span>
        </Link>

        {/* Desktop nav tabs (right-aligned, beside the bankroll widget) */}
        <nav className="hidden flex-1 items-center justify-end gap-1 lg:flex">
          {tabs.map((tab) => {
            const active = tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border border-primary/30 bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {/* Tails live bankroll ticker (wide screens) */}
        <div className="glass hidden items-center gap-3 rounded-full px-4 py-1.5 text-[11px] font-medium text-muted-foreground xl:flex">
          <span>
            Tails Bankroll{" "}
            <span className="font-bold tabular-nums text-foreground">
              {usd(bankroll.currentBalance)}
            </span>
          </span>
          <span className="h-3 w-px bg-border" />
          <span className="tabular-nums">
            Profit <span className="font-bold text-primary">+{bankroll.roiPercentage}%</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ProStatus />
          {isAdmin && (
            <Link
              to="/twitter"
              aria-label="Control Room"
              className="glass flex h-9 w-9 items-center justify-center rounded-full text-foreground transition hover:text-primary"
            >
              <Terminal className="h-4 w-4" />
            </Link>
          )}
          <ThemeToggle />
          {/* Mobile: profile icon with PRO badge */}
          <Link
            to="/profile"
            aria-label="Your profile"
            className="glass relative flex h-9 w-9 items-center justify-center rounded-full text-foreground transition hover:text-primary lg:hidden"
          >
            <User className="h-4 w-4" />
            {isPro && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-primary px-1 py-px text-[7px] font-extrabold tracking-wider text-primary-foreground shadow-glow-primary">
                PRO
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Pro strip — subtle, hidden once subscribed */}
      {!isPro && (
        <Link
          to="/pro"
          className="flex w-full items-center justify-center gap-1.5 border-t border-border/60 bg-primary/5 py-1.5 text-[10px] font-bold tracking-wide text-primary lg:hidden"
        >
          Unlock Pro picks · $19.99/mo
        </Link>
      )}
    </header>
  );
}
