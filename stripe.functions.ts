import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  checkSubscription,
  createCheckout,
  createPortal,
  isActiveStatus,
  PRICE_IDS,
  requestOrigin,
  type PlanId,
} from "./stripe.server";

// Creates a Stripe Checkout session for the chosen plan and returns its URL.
export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { plan?: string }) => {
    if (!data || (data.plan !== "monthly" && data.plan !== "yearly")) {
      throw new Error("Plan must be monthly or yearly");
    }
    return { plan: data.plan as PlanId };
  })
  .handler(async ({ data, context }) => {
    const { data: userData } = await context.supabase.auth.getUser();
    const email = userData.user?.email ?? "";
    const url = await createCheckout(context.userId, email, data.plan, requestOrigin());
    if (!url) throw new Error("Could not create checkout session");
    return { url, priceId: PRICE_IDS[data.plan] };
  });

// Live entitlement check: asks Stripe directly for this account's
// subscription and mirrors it into our table. Called on sign-in, on page
// load, periodically, and right after checkout returns.
export const checkMySubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: userData } = await context.supabase.auth.getUser();
    return checkSubscription(context.userId, userData.user?.email ?? "");
  });

// The signed-in member's subscription state, straight from our table.
export const getMySubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("subscriptions")
      .select("status, price_id, current_period_end, cancel_at_period_end")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!data) return null;
    return {
      status: data.status,
      isActive: isActiveStatus(data.status),
      plan:
        data.price_id === PRICE_IDS.monthly
          ? ("monthly" as const)
          : data.price_id === PRICE_IDS.yearly
            ? ("yearly" as const)
            : null,
      currentPeriodEnd: data.current_period_end,
      cancelAtPeriodEnd: data.cancel_at_period_end,
    };
  });

// Opens the Stripe customer portal so members can cancel or update cards.
export const createBillingPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const url = await createPortal(context.userId, requestOrigin());
    if (!url) throw new Error("No billing account found yet");
    return { url };
  });

// Free-code redemption, verified on the server. Grants comp Pro by recording
// an active entitlement on the account, so database-level gating (RLS)
// recognizes it — a localStorage marker alone only unlocks UI and is never
// trusted for data access.
export const redeemCompPro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { code?: string }) => {
    if (!data || data.code !== "TAILSNEVERFAILS1") throw new Error("Invalid code");
    return { code: data.code as string };
  })
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: context.userId,
        stripe_customer_id: null,
        stripe_subscription_id: "comp:TAILSNEVERFAILS1",
        price_id: "comp",
        status: "active",
        cancel_at_period_end: false,
        current_period_end: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error("Could not activate Pro");
    return { ok: true as const };
  });
