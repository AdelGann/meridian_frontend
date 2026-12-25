import type { Score, Ticker } from "@/lib/api";
import type { Row } from "./types";

export function sortTickers(tickers: Ticker[], favorites: string[]): Ticker[] {
  const favSet = new Set(favorites);
  return [...tickers].sort((a, b) => {
    const aFav = favSet.has(a.symbol) ? 1 : 0;
    const bFav = favSet.has(b.symbol) ? 1 : 0;
    if (aFav !== bFav) return bFav - aFav;
    return b.quoteVolume - a.quoteVolume;
  });
}

export function semaforo(dist: number | null) {
  if (dist === null) return { label: "—", cls: "text-muted" };
  if (dist <= 1) return { label: `🟢 ${dist > 0 ? "+" : ""}${dist}%`, cls: "text-good" };
  if (dist <= 3) return { label: `🟡 ${dist > 0 ? "+" : ""}${dist}%`, cls: "text-warn" };
  return { label: `🔴 ${dist > 0 ? "+" : ""}${dist}%`, cls: "text-bad" };
}

export function scoreBadge(score: number | null) {
  if (score === null) return "bg-elevated text-muted border-line";
  if (score >= 75) return "bg-good/15 text-good border-good/30";
  if (score >= 50) return "bg-warn/15 text-warn border-warn/30";
  return "bg-elevated text-muted border-line";
}

export function buildRows(tickers: Ticker[], scores: Score[]): Row[] {
  const scoreMap = new Map(scores.map((s) => [s.symbol, s]));
  return tickers.map((t) => {
    const s = scoreMap.get(t.symbol);
    if (!s) {
      return {
        symbol: t.symbol,
        name: t.baseAsset,
        price: t.price,
        change24h: t.change_24h,
        rsi: null,
        distSupport: null,
        support: null,
        resistance: null,
        emaState: null,
        score: null,
        action: null,
      };
    }
    return {
      symbol: t.symbol,
      name: t.baseAsset,
      price: s.price ?? t.price,
      change24h: s.change_24h ?? t.change_24h,
      rsi: Math.round(s.rsi),
      distSupport: s.dist_support ?? null,
      support: s.support ?? null,
      resistance: s.resistance ?? null,
      emaState: s.ema_state ?? null,
      score: s.score,
      action: s.action,
    };
  });
}

// Precio aproximado de compra/venta cuando la acción es WAIT:
//  - comprar cerca del soporte (esperar un retroceso)
//  - vender cerca de la resistencia (tomar ganancia en el rebote)
export function triggerPrices(row: Row) {
  if (row.action !== "WAIT" || !row.price) return null;
  const buy = row.support ?? row.price * 0.97;
  const sell = row.resistance ?? row.price * 1.1;
  return { buy, sell };
}
