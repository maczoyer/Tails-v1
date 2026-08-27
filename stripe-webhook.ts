import { createFileRoute } from "@tanstack/react-router";
import { constructWebhookEvent, handleWebhookEvent } from "@/lib/stripe.server";

// Stripe calls this endpoint for subscription lifecycle events. The signature
// check is the security boundary — never process unverified payloads.
export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("stripe-signature");
        if (!signature) return new Response("Missing signature", { status: 401 });

        const body = await request.text();
        let event;
        try {
          event = await constructWebhookEvent(body, signature);
        } catch {
          return new Response("Invalid signature", { status: 401 });
        }

        try {
          await handleWebhookEvent(event);
        } catch (err) {
          console.error("stripe webhook handler failed", err);
          return new Response("Handler error", { status: 500 });
        }
        return new Response(JSON.stringify({ received: true }), {
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
