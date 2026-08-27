import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ChevronDown, GraduationCap, Lock, Vault } from "lucide-react";
import { EdgeSimulator } from "@/components/learn/EdgeSimulator";
import { usePro } from "@/components/Pro";
import { glossaryList } from "@/data/glossary";
import { vaultIntro, vaultLocked, type VaultBlock } from "@/data/vault";

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title: "Learn — Tails.ai" },
      {
        name: "description",
        content:
          "Betting words explained simply, free for everyone. Pro members unlock the Pro Vault: the full science of how Tails finds an edge.",
      },
      { property: "og:title", content: "Learn — Tails.ai" },
      {
        property: "og:description",
        content: "Betting vocabulary in plain English, plus the Pro Vault for members.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://tailsai.lovable.app/learn" }],
  }),
  component: LearnPage,
});

function VocabDropdown({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <details className="glass group rounded-2xl" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BookOpen className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-tight">
              Betting Words, Explained Simply
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Every term Tails uses, in plain English.
            </span>
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className="rounded-full border border-ev/30 bg-ev/10 px-2.5 py-0.5 text-[9px] font-bold tracking-widest text-ev">
            FREE
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="grid gap-2.5 px-5 pb-5 sm:grid-cols-2">
        {glossaryList.map((g) => (
          <div key={g.term} className="rounded-xl border border-border/60 bg-secondary/30 p-3.5">
            <div className="text-xs font-bold text-foreground">{g.term}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{g.short}</p>
          </div>
        ))}
      </div>
    </details>
  );
}

function VaultBlocks({ blocks }: { blocks: VaultBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <section key={i} className="glass rounded-2xl p-5 sm:p-6">
          {b.heading && (
            <h3 className="text-base font-extrabold tracking-tight text-primary">{b.heading}</h3>
          )}
          <div className={`space-y-3 ${b.heading ? "mt-3" : ""}`}>
            {b.paragraphs.map((p, j) =>
              p.startsWith("Pro Tip:") ? (
                <p
                  key={j}
                  className="rounded-xl border border-ev/25 bg-ev/5 p-3.5 text-xs font-semibold leading-relaxed text-foreground"
                >
                  {p}
                </p>
              ) : (
                <p key={j} className="text-[13px] leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ),
            )}
          </div>
        </section>
      ))}
    </>
  );
}

function LearnPage() {
  const { isPro, openPaywall } = usePro();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          <GraduationCap className="h-7 w-7 text-primary" />
          Learn
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Master smart betting from the ground up. The words are free; the science is Pro.
        </p>
      </div>

      {/* Free users: vocabulary on top. Pro users: it moves below the Vault. */}
      {!isPro && <VocabDropdown defaultOpen />}

      <div className="mt-6">
        <div className="glass rounded-2xl border-primary/20 p-5 sm:p-7">
          <span className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-primary">
            <Vault className="h-3.5 w-3.5" />
            PRO VAULT
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
            The Pro Vault: The Science of Profit
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Created by Tails AI. Welcome to the Vault.
          </p>
        </div>

        <div className="mt-4 space-y-4">
          <section className="glass rounded-2xl p-5 sm:p-6">
            <h3 className="text-base font-extrabold tracking-tight">
              Introduction: Meet Your AI Edge
            </h3>
            <div className="mt-3 space-y-3">
              {vaultIntro.map((p, i) => (
                <p
                  key={i}
                  className={`text-[13px] leading-relaxed ${i === vaultIntro.length - 1 ? "font-bold text-foreground" : "text-muted-foreground"}`}
                >
                  {p}
                </p>
              ))}
            </div>
          </section>

          {/* Free interactive lesson: edge is belief minus price */}
          <EdgeSimulator />

          {isPro ? (
            <VaultBlocks blocks={vaultLocked} />
          ) : (
            <div className="relative overflow-hidden rounded-2xl">
              <div className="pointer-events-none space-y-4 select-none" aria-hidden>
                <div className="glass min-h-[320px] rounded-2xl p-5 opacity-70 blur-[6px] sm:min-h-[300px] sm:p-6">
                  <div className="h-4 w-2/3 rounded bg-secondary" />
                  <div className="mt-3 space-y-2">
                    <div className="h-2.5 w-full rounded bg-secondary" />
                    <div className="h-2.5 w-11/12 rounded bg-secondary" />
                    <div className="h-2.5 w-4/5 rounded bg-secondary" />
                  </div>
                </div>
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/40 p-6 text-center backdrop-blur-[2px]">
                <span className="glass flex h-11 w-11 items-center justify-center rounded-full text-primary">
                  <Lock className="h-5 w-5" />
                </span>
                <p className="max-w-xs text-sm font-bold">
                  4 modules waiting inside: +EV math, bankroll mechanics, variance, and the lie
                  detector.
                </p>
                <button
                  onClick={openPaywall}
                  className="rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
                >
                  Unlock the Vault — $19.99/mo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {isPro && (
        <div className="mt-6">
          <VocabDropdown />
        </div>
      )}
    </main>
  );
}
