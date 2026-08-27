import { Link, useRouterState } from "@tanstack/react-router";
import { Bot, DollarSign, Lightbulb, Zap } from "lucide-react";
import type { ComponentType } from "react";
import { LadderIcon } from "@/components/Logo";
import { useUser } from "@/components/User";

// Floating icon dock — mobile/tablet only. Active tab: solid accent pill with a
// crisp accent border and a text label (no liquid glass on the pill itself).
export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { hasBankroll } = useUser();

  const items: { label: string; to: string; icon: ComponentType<{ className?: string }> }[] = [
    { label: "Bankroll", to: "/bankroll", icon: DollarSign },
    ...(hasBankroll ? [{ label: "Tails", to: "/tails", icon: Bot }] : []),
    { label: "Picks", to: "/", icon: Zap },
    { label: "Learn", to: "/learn", icon: Lightbulb },
    { label: "Challenge", to: "/challenge", icon: LadderIcon },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-3 z-50 flex justify-center px-4 lg:hidden">
      <div className="glass flex items-center gap-1 rounded-full p-1.5">
        {items.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className={`flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 transition-all ${
                active
                  ? "border border-primary/20 bg-primary/15"
                  : "border border-transparent hover:text-foreground"
              }`}
            >
              <item.icon
                className={`h-5 w-5 ${active ? "text-primary" : "text-muted-foreground"}`}
              />
              <span
                className={`text-[8px] font-bold tracking-wide ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
