import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Theme = "dark" | "light";

export const ACCENTS = [
  { id: "purple", label: "Purple", hex: "#8B5CF6" },
  { id: "green", label: "Green", hex: "#00E676" },
  { id: "pink", label: "Pink", hex: "#EC4899" },
  { id: "red", label: "Red", hex: "#EF4444" },
  { id: "blue", label: "Blue", hex: "#3B82F6" },
  { id: "orange", label: "Orange", hex: "#F97316" },
  { id: "khaki", label: "Khaki", hex: "#C2B280" },
] as const;
export type AccentId = (typeof ACCENTS)[number]["id"];

const ThemeCtx = createContext<{
  theme: Theme;
  toggleTheme: () => void;
  accent: AccentId;
  setAccent: (a: AccentId) => void;
}>({ theme: "dark", toggleTheme: () => {}, accent: "purple", setAccent: () => {} });

export const useTheme = () => useContext(ThemeCtx);

// Keeps the iOS/Safari status bar matched to the live theme + accent by
// mirroring the app's computed background into <meta name="theme-color">.
function syncThemeColor() {
  requestAnimationFrame(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    if (!bg) return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = bg;
  });
}

// Default first-open experience: dark mode + purple accent.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [accent, setAccentState] = useState<AccentId>("purple");

  useEffect(() => {
    if (localStorage.getItem("tails-theme") === "light") setTheme("light");
    const a = localStorage.getItem("tails-accent");
    if (a && ACCENTS.some((x) => x.id === a)) setAccentState(a as AccentId);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
    localStorage.setItem("tails-theme", theme);
    syncThemeColor();
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset["accent"] = accent;
    localStorage.setItem("tails-accent", accent);
    syncThemeColor();
  }, [accent]);

  return (
    <ThemeCtx.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
        accent,
        setAccent: setAccentState,
      }}
    >
      {children}
    </ThemeCtx.Provider>
  );
}
