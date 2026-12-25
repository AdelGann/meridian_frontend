import type { Backtest } from "@/lib/types";

// Resultado simulado (placeholder hasta conectar el motor real de backtest).
export function runBacktest(symbol: string, tp: number, sl: number): Backtest {
  const seed = symbol.length + tp * 3 + sl * 5;
  const winRate = Math.round(38 + (seed % 15)); // 38-52%
  const trades = 40 + (seed % 40);
  const totalReturn = ((winRate / 100) * tp - (1 - winRate / 100) * sl) * (trades / 100);
  const profitFactor = (winRate / 100) * tp / Math.max(0.1, (1 - winRate / 100) * sl);
  return {
    id: crypto.randomUUID(),
    symbol,
    tp,
    sl,
    winRate,
    profitFactor: Math.round(profitFactor * 100) / 100,
    drawdown: Math.round(8 + (seed % 20) * 10) / 10,
    totalReturn: Math.round(totalReturn * 10) / 10,
    trades,
    createdAt: new Date().toLocaleString("es"),
  };
}
