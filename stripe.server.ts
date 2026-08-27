import Stripe from "stripe";
import { getRequestHeader } from "@tanstack/react-start/server";

// Live price IDs from the connected Stripe account.
export const PRICE_IDS = {
  monthly: "price_1U7PXtDeGIJFzjOQT5Q3epWc",
  yearly: "price_1U7PcADeGIJFzjOQQMJE0SlB",
} as const;

export type PlanId = keyof typeof PRICE_IDS;

export const requestOrigin = () =>
  getRequestHeader("origin") ?? getRequestHeader("referer")?.replace(/\/$/, "") ?? "";

const getStripe = () =>
  new Stripe(process.env["STRIPE_SECRET_KEY"]!, {
    httpClient: Stripe.createFetchHttpClient(),
  });

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

export const isActiveStatus = (status: string | null | undefined) =>
  !!status && ACTIVE_STATUSES.has(status);

// Find or create the Stripe customer for this account and remember the link.
const ensureCustomer = async (stripe: Stripe, userId: string, email: string) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row } = await supabaseAdmin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (row?.stripe_customer_id) return row.stripe_customer_id;

  const existing = email
    ? await stripe.customers.list({ email, limit: 1 })
    : { data: [] };
  const customer =
    existing.data[0] ??
    (await stripe.customers.create({
      ...(email ? { email } : {}),
      metadata: { tails_user_id: userId },
    }));

  await supabaseAdmin
    .from("subscriptions")
    .upsert(
      { user_id: userId, stripe_customer_id: customer.id, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  return customer.id;
};

export async function createCheckout(
  userId: string,
  email: string,
  plan: PlanId,
  origin: string,
) {
  const stripe = getStripe();
  const customerId = await ensureCustomer(stripe, userId, email);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: userId,
    line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
    // Members can enter TAILS promo codes on the Stripe checkout page.
    allow_promotion_codes: true,
    metadata: { tails_user_id: userId, plan },
    subscription_data: { metadata: { tails_user_id: userId, plan } },
    success_url: `${origin}/pro?checkout=success`,
    cancel_url: `${origin}/pro?checkout=canceled`,
  });
  return session.url;
}

// Mirror a Stripe subscription into our table. Tolerant of API-version field
// moves (current_period_end lives on items in newer Stripe APIs).
export async function syncSubscription(sub: Stripe.Subscription) {
  const userId = sub.metadata?.["tails_user_id"] as string | undefined;
  if (!userId) return;

  const item = sub.items?.data?.[0];
  const periodEndRaw =
    (item as { current_period_end?: number } | undefined)?.current_period_end ??
    (sub as unknown as { current_period_end?: number }).current_period_end;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Never let a stale or inactive Stripe record wipe out a comp entitlement
  // granted via a free code — real subscription states always win.
  if (!isActiveStatus(sub.status)) {
    const { data: existing } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (existing?.stripe_subscription_id?.startsWith("comp:")) return;
  }
  await supabaseAdmin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
      stripe_subscription_id: sub.id,
      price_id: item?.price?.id ?? null,
      status: sub.status,
      cancel_at_period_end: Boolean(sub.cancel_at_period_end),
      current_period_end: periodEndRaw ? new Date(periodEndRaw * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

export async function handleWebhookEvent(event: Stripe.Event) {
  const stripe = getStripe();
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription" && session.subscription) {
        const sub = await stripe.subscriptions.retrieve(
          session.subscription as string,
        );
        // client_reference_id carries the user id even if metadata is missing.
        if (!sub.metadata?.["tails_user_id"] && session.client_reference_id) {
          sub.metadata = { ...sub.metadata, tails_user_id: session.client_reference_id };
        }
        await syncSubscription(sub);
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      await syncSubscription(event.data.object as Stripe.Subscription);
      break;
    }
    default:
      break;
  }
}

export async function createPortal(userId: string, origin: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row } = await supabaseAdmin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row?.stripe_customer_id) return null;
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: row.stripe_customer_id,
    return_url: `${origin}/profile`,
  });
  return session.url;
}

export async function constructWebhookEvent(body: string, signature: string) {
  const secret = process.env["STRIPE_WEBHOOK_SECRET"];
  if (!secret) throw new Error("Webhook secret not configured");
  return getStripe().webhooks.constructEventAsync(body, signature, secret);
}

// Live entitlement check straight from Stripe, keyed on the account email.
// Also mirrors the result into our table so the webhook isn't required for
// Pro to activate right after checkout.
export async function checkSubscription(userId: string, email: string) {
  const none = {
    status: null as string | null,
    isActive: false,
    plan: null as PlanId | null,
    currentPeriodEnd: null as string | null,
    cancelAtPeriodEnd: false,
  };
  if (!email) return none;
  const stripe = getStripe();
  const customers = await stripe.customers.list({ email, limit: 1 });
  const customer = customers.data[0];
  if (!customer) return none;

  const subs = await stripe.subscriptions.list({
    customer: customer.id,
    status: "all",
    limit: 10,
  });
  const sub = subs.data.find((s) => isActiveStatus(s.status)) ?? subs.data[0];
  if (!sub) return none;

  // Make sure future webhook events can find this account.
  if (!sub.metadata?.["tails_user_id"]) {
    sub.metadata = { ...sub.metadata, tails_user_id: userId };
    await stripe.subscriptions.update(sub.id, {
      metadata: { tails_user_id: userId },
    });
  }
  await syncSubscription(sub);

  const item = sub.items?.data?.[0];
  const periodEndRaw =
    (item as { current_period_end?: number } | undefined)?.current_period_end ??
    (sub as unknown as { current_period_end?: number }).current_period_end;
  const priceId = item?.price?.id ?? "";
  return {
    status: sub.status,
    isActive: isActiveStatus(sub.status),
    plan:
      priceId === PRICE_IDS.monthly
        ? ("monthly" as const)
        : priceId === PRICE_IDS.yearly
          ? ("yearly" as const)
          : null,
    currentPeriodEnd: periodEndRaw ? new Date(periodEndRaw * 1000).toISOString() : null,
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
  };
}
