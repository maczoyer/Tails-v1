import type { LegalSection } from "@/data/legal";

export function LegalDoc({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 text-xs font-semibold tracking-widest text-muted-foreground">
        LAST UPDATED: {updated}
      </p>
      <div className="mt-6 space-y-4">
        {sections.map((s) => (
          <section key={s.heading} className="glass rounded-2xl p-5 sm:p-6">
            <h2 className="text-sm font-bold tracking-tight text-primary">{s.heading}</h2>
            <div className="mt-2.5 space-y-2.5">
              {s.body.map((p, i) => (
                <p key={i} className="text-xs leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ))}
              {s.list && (
                <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
                  {s.list.map((li) => (
                    <li key={li}>{li}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
