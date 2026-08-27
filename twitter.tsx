import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, CalendarClock, ListChecks, ShieldAlert } from "lucide-react";
import { useUser } from "@/components/User";
import { TwitterTerminal } from "@/components/social/TwitterTerminal";

export const Route = createFileRoute("/twitter")({
  head: () => ({
    meta: [
      { title: "Control Room — Tails.ai" },
      { name: "description", content: "Admin mission control for the Tails bot." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ControlRoomPage,
});

const schedule = [
  { time: "9:00 AM ET", what: "Free Daily Pick tweet — the unlocked pick with model edge" },
  { time: "11:30 PM ET", what: "Results recap — every win and loss, posted automatically" },
  { time: "Sundays 12:00 PM ET", what: "Bankroll update — straight from the verified ledger" },
];

const walkthrough = [
  "Open x.com/@TailsBettingAI in another tab.",
  "At 9:00 AM ET, confirm the Free Daily Pick tweet matches the pick shown on the Picks page.",
  "Compare the odds in the tweet with the Check Odds screen — they should match the best book.",
  "After the final game, watch for the 11:30 PM recap with the updated record and bankroll.",
];

function ControlRoomPage() {
  const { isAdmin } = useUser();

  if (!isAdmin) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-16 pt-24 text-center sm:px-6">
        <span className="glass flex h-14 w-14 items-center justify-center rounded-2xl text-primary">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold tracking-tight">Admin Only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The Control Room is where the admin monitors the bot's posting engine. This area isn't
          part of the member experience.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Control Room</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mission control: confirm the bot is posting picks and bankroll updates on schedule.
        </p>
      </div>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4 overflow-hidden">
          {/* Bot integration status */}
          <section className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
                <BadgeCheck className="h-4 w-4 text-primary" />
                Twitter Bot Integration
              </h2>
              <span className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold tracking-widest text-primary">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary shadow-glow-primary" />
                ACTIVE
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Connected as <span className="font-bold text-foreground">@TailsBettingAI</span>.
              Posting is enabled and the automation queue is armed.
            </p>
          </section>

          {/* Daily tweet schedule */}
          <section className="glass rounded-2xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
              <CalendarClock className="h-4 w-4 text-primary" />
              Daily Tweet Schedule
            </h2>
            <div className="mt-3 space-y-2">
              {schedule.map((s) => (
                <div
                  key={s.time}
                  className="flex items-center gap-3 rounded-xl bg-secondary/40 px-3.5 py-2.5"
                >
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-primary">
                    {s.time}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{s.what}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Verification walkthrough */}
          <section className="glass rounded-2xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
              <ListChecks className="h-4 w-4 text-primary" />
              Verify Live Tweeting
            </h2>
            <ol className="mt-3 space-y-2.5">
              {walkthrough.map((step, i) => (
                <li key={step} className="flex items-start gap-2.5 text-[11px] leading-relaxed">
                  <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="min-w-0 overflow-hidden">
          <TwitterTerminal />
        </div>
      </div>
    </main>
  );
}
