import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useUser } from "@/components/User";

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const toDecimal = (american: string) => {
  const n = Number(american.replace("+", ""));
  if (!n || Number.isNaN(n)) return 0;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
};

// The user's own bankroll growth curve, rebuilt from their settled tails.
export function MyGrowthChart() {
  const { start, bets } = useUser();
  const startN = Number(start) || 0;

  let roll = startN;
  const points = [{ label: "Start", value: startN }];
  [...bets]
    .filter((b) => b.result)
    .sort((a, b) => a.id - b.id)
    .forEach((b) => {
      // Push and void are no-action: the stake refunds and the line stays flat.
      if (b.result === "won") roll += b.stake * (toDecimal(b.odds) - 1);
      else if (b.result === "lost") roll -= b.stake;
      points.push({ label: b.date.slice(5), value: Math.round(roll * 100) / 100 });
    });

  return (
    <section className="glass flex h-full flex-col rounded-2xl p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-tight">My Growth Chart</h2>
        <span className="text-[10px] font-bold tracking-widest text-muted-foreground">
          EVERY SETTLED TAIL, PLOTTED
        </span>
      </div>
      {points.length < 2 ? (
        <div className="flex min-h-48 flex-1 items-center justify-center px-4 text-center">
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            {startN > 0
              ? `Starting at ${usd(startN)}. Settle your first tail and the curve ignites here.`
              : "Set your starting bankroll above and the curve draws itself as your tails settle."}
          </p>
        </div>
      ) : (
        <div className="min-h-48 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
              <defs>
                <linearGradient id="myGrowth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["dataMin", "dataMax"]}
                tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => usd(v)}
                width={58}
              />
              <Tooltip
                formatter={(v) => [usd(Number(v)), "Bankroll"]}
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  fontSize: 11,
                }}
                labelStyle={{ color: "var(--muted-foreground)" }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={2}
                fill="url(#myGrowth)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
