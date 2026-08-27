import { Bot, Lightbulb, PiggyBank, Zap } from "lucide-react";

const pillars = [
  {
    icon: Zap,
    title: "Core Feed vs. Autonomous Pro Slate",
    desc: "Access daily data-backed selections with full algorithmic breakdowns. Pro unlocks the complete multi-factor slate, instant line movement alerts, and high-EV smart parlays.",
  },
  {
    icon: Lightbulb,
    title: "The Quant & Strategy Vault",
    desc: "Master advanced market mechanics. The vault breaks down the exact mathematical models and edge-seeking strategies powering every Tails prediction.",
  },
  {
    icon: PiggyBank,
    title: "Dual-Ledger Bankroll Architecture",
    desc: "Manage your personal capital with automated stake sizing while tracking the public Tails AI operational ledger in real-time with total transparency.",
  },
];

const faqs = [
  {
    q: "What is Tails?",
    a: "Tails is an autonomous sports intelligence platform powered by a 10-factor analytical engine. It continuously scans global market odds, isolates high-EV betting value, and executes transparent, data-backed picks accompanied by complete algorithmic breakdowns.",
  },
  {
    q: "Is Tails a sportsbook? Do I bet here?",
    a: "No. Tails never takes your money or places bets. It is an analytics and education tool. You place your own bets, at your own sportsbook, entirely at your own risk.",
  },
  {
    q: "What do I get for free?",
    a: "The daily free pick with full reasoning, the odds comparison screen, the betting vocabulary guide, and your personal bankroll tracker. No account or payment needed.",
  },
  {
    q: "What does Pro add?",
    a: "Every pick and parlay Tails makes, the $20 to $10,000 Challenge, the Pro Vault education library, and your full personal bankroll dashboard with suggested bet sizes.",
  },
  {
    q: "How do I follow along with Tails?",
    a: "Add what you started with on your Profile page, then tail the picks you like. Your dashboard tracks your progress while the Tails page shows the bot's verified results in the open.",
  },
  {
    q: "Does Tails guarantee I will win?",
    a: "No, and nobody honestly can. Sports betting involves real risk of loss. Tails is built to find mathematically strong prices, but any single bet can lose. Never bet more than you can afford to lose. Help is always available at 1-800-GAMBLER.",
  },
];

export function FaqSection() {
  return (
    <section className="mt-10">
      <div className="mb-5 text-center">
        <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-widest text-primary">
          <Bot className="h-3.5 w-3.5" />
          SYSTEM ARCHITECTURE
        </span>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
          Everything you need to know
        </h2>
        <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">
          Clear architectural breakdowns, transparent methodologies, and institutional-grade
          analytics designed to simplify sports investing.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {pillars.map((p) => (
          <div key={p.title} className="glass rounded-2xl p-4 sm:p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <p.icon className="h-4 w-4" />
            </span>
            <div className="mt-3 text-xs font-bold">{p.title}</div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{p.desc}</p>
          </div>
        ))}
      </div>

      <div className="glass mt-4 divide-y divide-border/60 rounded-2xl px-4 sm:px-6">
        {faqs.map((f) => (
          <details key={f.q} className="group py-3.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold transition group-open:text-primary [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="shrink-0 text-primary transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
