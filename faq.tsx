import { createFileRoute } from "@tanstack/react-router";
import { FaqSection } from "@/components/FaqSection";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Tails.ai" },
      {
        name: "description",
        content:
          "Answers in plain English: what Tails is, what you get free vs Pro, how the two bankrolls work, and how to follow along safely.",
      },
      { property: "og:title", content: "FAQ — Tails.ai" },
      {
        property: "og:description",
        content: "Answers in plain English about Tails, free picks, Pro, and bankroll tracking.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/faq" }],
  }),
  component: () => (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <FaqSection />
    </main>
  ),
});
