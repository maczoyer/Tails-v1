import { Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border bg-background/50 backdrop-blur-2xl">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold">
          <Link to="/faq" className="text-muted-foreground transition hover:text-primary">
            FAQ
          </Link>
          <Link to="/terms" className="text-muted-foreground transition hover:text-primary">
            Terms of Service
          </Link>
          <Link to="/privacy" className="text-muted-foreground transition hover:text-primary">
            Privacy Policy
          </Link>
          <a
            href="tel:18004262537"
            className="flex items-center gap-1.5 font-bold text-primary transition hover:brightness-110"
          >
            <Phone className="h-3 w-3" />
            1-800-GAMBLER
          </a>
        </nav>
        <p className="mx-auto mt-5 max-w-2xl text-center text-[11px] leading-relaxed text-muted-foreground">
          Tails.ai is a sports analytics and education platform. We are not a sportsbook and we
          never accept wagers. Sports betting involves substantial risk of loss. Past performance
          never guarantees future results. You must be 18+ (or the legal age in your jurisdiction).
          If gambling stops being fun, call or text{" "}
          <a href="tel:18004262537" className="font-bold text-foreground">
            1-800-GAMBLER
          </a>
          , free and confidential, 24/7.
        </p>
        <p className="mt-4 text-center text-[10px] text-muted-foreground/70">
          © 2026 Tails.ai · All rights reserved
        </p>
      </div>
    </footer>
  );
}
