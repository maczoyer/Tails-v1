import { createFileRoute } from "@tanstack/react-router";
import { LegalDoc } from "@/components/LegalDoc";
import { privacySections, privacyUpdated } from "@/data/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Tails.ai" },
      {
        name: "description",
        content:
          "How Tails.ai collects, uses, and protects your account, subscription, and bankroll tracking data. We never sell your personal data.",
      },
      { property: "og:title", content: "Privacy Policy — Tails.ai" },
      {
        property: "og:description",
        content: "How Tails.ai collects, uses, and protects your data.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/privacy" }],
  }),
  component: () => (
    <LegalDoc title="Privacy Policy" updated={privacyUpdated} sections={privacySections} />
  ),
});
