import { Bot } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Scroll-based "Tails is thinking" reveal: each bet card shows a brief inline
// AI-processing state the first time it scrolls into view, then fades in.
export function AiReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"waiting" | "thinking" | "done">("waiting");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("thinking");
          io.disconnect();
        }
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (state !== "thinking") return;
    // Long enough to actually read the message before the pick lands.
    const t = setTimeout(() => setState("done"), 1500);
    return () => clearTimeout(t);
  }, [state]);

  if (state === "done") {
    return <div className="animate-in fade-in duration-500">{children}</div>;
  }

  return (
    <div ref={ref} className="min-h-32">
      {state === "thinking" && (
        <div className="ai-border flex min-h-32 items-center justify-center gap-2 rounded-2xl text-xs font-bold text-primary">
          <Bot className="h-4 w-4 animate-pulse" />
          Tails is thinking hard…
        </div>
      )}
    </div>
  );
}
