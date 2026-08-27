import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useUser } from "@/components/User";
import { checkMySubscription } from "@/lib/stripe.functions";

const ProCtx = createContext<{
  isPro: boolean;
  openPaywall: () => void;
  activatePro: () => void;
  refreshPro: () => void;
}>({
  isPro: false,
  openPaywall: () => {},
  activatePro: () => {},
  refreshPro: () => {},
});

export const usePro = () => useContext(ProCtx);

// Pro unlocks two ways: a real Stripe subscription synced to the account
// (checked against the database), or a device-local comp marker from a free
// code — both strictly tied to a signed-in account, never to guests.
export function ProProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { email, isSignedIn, openAuth } = useUser();
  const [proEmail, setProEmail] = useState<string | null>(null);
  const [subActive, setSubActive] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("tails-pro");
    if (!stored) return;
    if (stored === "1") {
      // Legacy marker: adopt it only if a signed-in account exists to claim it.
      try {
        const acc = JSON.parse(localStorage.getItem("tails-account") ?? "null");
        if (acc?.email) {
          localStorage.setItem("tails-pro", String(acc.email));
          setProEmail(String(acc.email));
        } else {
          localStorage.removeItem("tails-pro");
        }
      } catch {
        localStorage.removeItem("tails-pro");
      }
    } else {
      setProEmail(stored);
    }
  }, []);

  // Paid entitlement is verified live against Stripe (and mirrored into the
  // database) — re-checked on sign-in, on load, and once a minute while the
  // app is open so cancellations and new payments show up on their own.
  const refreshPro = () => {
    if (!isSignedIn) {
      setSubActive(false);
      return;
    }
    void checkMySubscription()
      .then((res) => setSubActive(Boolean(res?.isActive)))
      .catch(() => {
        /* keep last known state on transient errors */
      });
  };

  useEffect(() => {
    refreshPro();
    if (!isSignedIn) return;
    const t = setInterval(refreshPro, 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, email]);

  const activatePro = () => {
    // Subscriptions belong to verified accounts only — guests must sign in first.
    if (!isSignedIn || !email) {
      openAuth();
      return;
    }
    localStorage.setItem("tails-pro", email);
    setProEmail(email);
  };

  return (
    <ProCtx.Provider
      value={{
        isPro: isSignedIn && ((proEmail !== null && proEmail === email) || subActive),
        activatePro,
        refreshPro,
        // Upgrades live on the dedicated Pro page, not an overlay modal.
        openPaywall: () => navigate({ to: "/pro" }),
      }}
    >
      {children}
    </ProCtx.Provider>
  );
}
