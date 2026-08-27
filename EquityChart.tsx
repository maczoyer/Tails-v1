import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { bankroll, LIVE_DATE } from "@/data/mockData";

const MUTED = "oklch(0.711 0.035 256.8)";
const GRID = "oklch(1 0 0 / 6%)";

const ranges = [
  { id: "7D", n: 3 },
  { id: "30D", n: 5 },
  { id: "YTD", n: 8 },
  { id: "ALL", n: Number.MAX_SAFE_INTEGER },
] as const;

const usd = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

// Reads the live accent + model-line colors from CSS tokens and re-reads them
// whenever the theme or accent changes (SVG attrs can't follow CSS vars alone).
function useChartColors() {
  const [colors, setColors] = useState({ real: "#8B5CF6", model: "#f8fafc" });
  useEffect(() => {
    const read = () => {
      const cs = getComputedStyle(document.documentElement);
      setColors({
        real: cs.getPropertyValue("--primary").trim() || "#8B5CF6",
        model: cs.getPropertyValue("--chart-model").trim() || "#f8fafc",
      });
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-accent"],
    });
    return () => mo.disconnect();
  }, []);
  return colors;
}

function ChartTooltip({
  active,
  payload,
  label,
  colors,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: number | string }>;
  label?: string;
  colors: { real: string; model: string };
}) {
  if (!active || !payload?.length) return null;
  const get = (key: string) => Number(payload.find((p) => p.dataKey === key)?.value ?? 0);
  return (
    <div className="glass rounded-xl px-3.5 py-2.5 text-xs">
      <div className="mb-1.5 font-bold text-foreground">{label}</div>
      <div className="flex items-center gap-2 tabular-nums">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors.real }} />
        <span className="text-muted-foreground">Real results</span>
        <span className="ml-auto font-bold" style={{ color: colors.real }}>
          {usd(get("actualBankroll"))}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2 tabular-nums">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors.model }} />
        <span className="text-muted-foreground">Model expectation</span>
        <span className="ml-auto font-bold" style={{ color: colors.model }}>
          {usd(get("expectedValue"))}
        </span>
      </div>
    </div>
  );
}

export function EquityChart() {
  const [range, setRange] = useState<(typeof ranges)[number]["id"]>("ALL");
  const colors = useChartColors();
  const n = ranges.find((r) => r.id === range)?.n ?? bankroll.history.length;
  const data = bankroll.history.slice(-n);
  const hasHistory = bankroll.history.length > 1;

  return (
    <section className="glass rounded-2xl p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold tracking-tight">Bankroll Growth</h2>
          <div className="mt-1.5 flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full shadow-glow-primary"
                style={{ background: colors.real }}
              />
              Real results
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors.model }} />
              Model expectation
            </span>
          </div>
        </div>
        <div className="flex gap-1">
          {ranges.map((r) => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                range === r.id
                  ? "border border-primary/30 bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.id}
            </button>
          ))}
        </div>
      </div>

      {hasHistory ? (
        <div className="h-64 w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="realFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors.real} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={colors.real} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="modelFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors.model} stopOpacity={0.14} />
                  <stop offset="100%" stopColor={colors.model} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: MUTED, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                tick={{ fill: MUTED, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
                domain={["dataMin - 200", "dataMax + 200"]}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(1)}k`}
              />
              <Tooltip content={<ChartTooltip colors={colors} />} cursor={{ stroke: GRID }} />
              <Area
                type="monotone"
                dataKey="expectedValue"
                stroke={colors.model}
                strokeWidth={2}
                fill="url(#modelFill)"
                dot={false}
                activeDot={{ r: 4, fill: colors.model, stroke: "none" }}
              />
              <Area
                type="monotone"
                dataKey="actualBankroll"
                stroke={colors.real}
                strokeWidth={2}
                fill="url(#realFill)"
                dot={false}
                activeDot={{ r: 4, fill: colors.real, stroke: "none" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center sm:h-80">
          <div className="text-3xl font-extrabold tabular-nums tracking-tight text-primary">
            {usd(bankroll.startingBalance)}
          </div>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Tails went live {LIVE_DATE}. No fake history here — this chart ignites with the first
            settled picks.
          </p>
        </div>
      )}
    </section>
  );
}
