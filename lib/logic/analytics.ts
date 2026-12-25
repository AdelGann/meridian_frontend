import type { AnalyticsEvent, Signal, Trade } from "@/lib/types";

export function buildEvents(trades: Trade[], signals: Signal[]): AnalyticsEvent[] {
  return [
    ...trades.map((t, i) => ({
      id: `op-${i}`,
      date: t.closedAt,
      label: t.symbol,
      type: "operación" as const,
      result: t.result,
      won: t.result > 0,
    })),
    ...signals
      .filter((s) => s.hit !== null)
      .map((s, i) => ({
        id: `sig-${i}`,
        date: s.createdAt.slice(0, 10),
        label: s.symbol,
        type: "señal" as const,
        result: s.hit ? 10 : -3,
        won: s.hit as boolean,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

export function computeStats(events: AnalyticsEvent[]) {
  const wins = events.filter((e) => e.won);
  const losses = events.filter((e) => !e.won);
  const winRate = events.length ? Math.round((wins.length / events.length) * 100) : 0;
  const totalPnl = events.reduce((a, e) => a + e.result, 0);
  const grossWin = wins.reduce((a, e) => a + e.result, 0);
  const grossLoss = Math.abs(losses.reduce((a, e) => a + e.result, 0));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : 0;
  const avgWin = wins.length ? grossWin / wins.length : 0;
  const avgLoss = losses.length ? grossLoss / losses.length : 0;
  const best = events.length ? Math.max(...events.map((e) => e.result)) : 0;
  const worst = events.length ? Math.min(...events.map((e) => e.result)) : 0;

  let cum = 0;
  let peak = 0;
  let maxDD = 0;
  const cumulative = events.map((e, i) => {
    cum += e.result;
    peak = Math.max(peak, cum);
    maxDD = Math.max(maxDD, peak - cum);
    return { index: i, value: Math.round(cum * 10) / 10 };
  });

  const byMonth: Record<string, number> = {};
  for (const e of events) {
    const m = e.date.slice(0, 7);
    byMonth[m] = (byMonth[m] ?? 0) + e.result;
  }
  const monthly = Object.entries(byMonth)
    .map(([month, pnl]) => ({
      month: month.slice(5) + "/" + month.slice(2, 4),
      pnl: Math.round(pnl * 10) / 10,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return {
    wins: wins.length,
    losses: losses.length,
    winRate,
    totalPnl,
    profitFactor,
    avgWin,
    avgLoss,
    best,
    worst,
    maxDrawdown: maxDD,
    cumulative,
    monthly,
  };
}
