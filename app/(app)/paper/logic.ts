import type { Candle } from "@/lib/api";
import type { Account, ChartCandle, OrderSide, OrderType } from "@/lib/types";
import { makeOrder } from "@/lib/logic/trading";

export function toChart(candles: Candle[]): ChartCandle[] {
  return candles.map((c) => ({
    time: Math.floor(new Date(c.openTime).getTime() / 1000),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume,
  }));
}

export function submitOrder(
  account: Account,
  p: {
    symbol: string;
    side: OrderSide;
    type: OrderType;
    price: number;
    amount: number;
    currentPrice: number;
    holdings: number;
  },
): Account {
  if (p.type === "market") {
    if (p.side === "buy") {
      if (p.amount <= 0 || p.amount > account.balance || !p.currentPrice) return account;
      const quantity = p.amount / p.currentPrice;
      return {
        balance: account.balance - p.amount,
        positions: [
          ...account.positions,
          { id: crypto.randomUUID(), symbol: p.symbol, quantity, entryPrice: p.currentPrice },
        ],
        orders: [makeOrder("buy", "market", p.currentPrice, quantity, p.symbol), ...account.orders],
      };
    }
    if (p.amount <= 0 || p.amount > p.holdings || !p.currentPrice) return account;
    let remaining = p.amount;
    const positions = account.positions
      .map((pos) => {
        if (pos.symbol !== p.symbol || remaining <= 0) return pos;
        const sell = Math.min(pos.quantity, remaining);
        remaining -= sell;
        return { ...pos, quantity: pos.quantity - sell };
      })
      .filter((pos) => pos.quantity > 1e-12);
    return {
      balance: account.balance + p.amount * p.currentPrice,
      positions,
      orders: [makeOrder("sell", "market", p.currentPrice, p.amount, p.symbol), ...account.orders],
    };
  }

  // limit / stop / tp → orden pendiente
  if (!p.price || p.amount <= 0) return account;
  return {
    ...account,
    orders: [makeOrder(p.side, p.type, p.price, p.amount, p.symbol), ...account.orders],
  };
}
