import { useState, type FormEvent } from "react";
import { useUser } from "@/components/User";

// Time-based greeting — always the absolute top element once you're signed in
// or tracking a bankroll. Hidden entirely for fresh guests. `srPrefix` keeps
// the accessible h1 page-specific for screen readers and SEO.
export function Greeting({ srPrefix = "Tails.ai · " }: { srPrefix?: string }) {
  const { displayName, setDisplayName, isSignedIn, hasBankroll } = useUser();
  const [draft, setDraft] = useState("");

  if (!isSignedIn && !hasBankroll) return null;

  const hour = new Date().getHours();
  const daypart = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) setDisplayName(draft.trim().slice(0, 24));
  };

  return (
    <section className="mb-6 sm:mb-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        <span className="sr-only">{srPrefix}</span>
        Good {daypart}
        {displayName ? `, ${displayName}` : ""}.
      </h1>
      {!displayName && (
        <form onSubmit={save} className="mt-3 flex max-w-sm gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            required
            maxLength={24}
            placeholder="What should Tails call you?"
            aria-label="Display name"
            className="w-full rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-semibold outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/50"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110"
          >
            Save
          </button>
        </form>
      )}
    </section>
  );
}
