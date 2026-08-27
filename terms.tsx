import { createFileRoute } from "@tanstack/react-router";
import { LegalDoc } from "@/components/LegalDoc";
import { termsSections, termsUpdated } from "@/data/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Tails.ai" },
      {
        name: "description",
        content:
          "The terms for using Tails.ai: an analytics and education platform, not a sportsbook. No guaranteed profits, subscription and cancellation rules.",
      },
      { property: "og:title", content: "Terms of Service — Tails.ai" },
      {
        property: "og:description",
        content: "The terms for using Tails.ai, an analytics and education platform.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/terms" }],
  }),
  component: () => (
    <LegalDoc title="Terms of Service & Disclaimer" updated={termsUpdated} sections={termsSections} />
  ),
});
