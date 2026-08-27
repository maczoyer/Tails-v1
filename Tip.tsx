import { CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// Tap-to-explain tooltip: plain-English help for unavoidable betting terms.
export function Tip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label="What does this mean?"
        onClick={() => setOpen((v) => !v)}
        className="text-muted-foreground/70 transition-colors hover:text-ev"
      >
        <CircleHelp className="h-3 w-3" />
      </button>
      {open && (
        <span className="glass absolute bottom-full left-1/2 z-[70] mb-2 block w-52 -translate-x-1/2 rounded-xl p-3 text-left text-[11px] font-normal normal-case leading-relaxed tracking-normal text-foreground">
          {text}
        </span>
      )}
    </span>
  );
}