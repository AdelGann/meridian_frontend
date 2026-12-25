import type { Account, Order, OrderSide, OrderType, Position } from "@/lib/types";

export const INITIAL_BALANCE = 10000;
export const SYMBOLS = ["ETHUSDT", "SOLUSDT", "LINKUSDT", "AVAXUSDT", "BTCUSDT", "BNBUSDT"];
export const INTERVALS = ["5m", "15m", "30m", "1h", "4h", "1d", "1w"] as const;

export const ORDER_TYPES: { key: OrderType; label: string }[] = [
  { key: "market", label: "Mercado" },
  { key: "limit", label: "Límite" },
  { key: "stop", label: "Stop loss" },
  { key: "tp", label: "Take profit" },
];

export function holdingsOf(positions: Position[], symbol: string): number {
  return positions.filter((p) => p.symbol === symbol).reduce((a, p) => a + p.quantity, 0);
}

// Ejecuta órdenes pendientes cuando el precio cruza su disparo.
export function executeOrders(account: Account, symbol: string, price: number): Account {
  let balance = account.balance;
  let positions = [...account.positions];
  const orders = account.orders.map((o) => ({ ...o }));

  for (const o of orders) {
    if (o.status !== "open" || o.symbol !== symbol || o.price == null) continue;

    const triggered =
      (o.type === "limit" && o.side === "buy" && price <= o.price) ||
      (o.type === "limit" && o.side === "sell" && price >= o.price) ||
      (o.type === "stop" && price <= o.price) ||
      (o.type === "tp" && price >= o.price);

    if (!triggered) continue;
    o.status = "filled";

    if (o.side === "buy") {
      balance -= o.quantity * o.price;
      positions.push({ id: crypto.randomUUID(), symbol, quantity: o.quantity, entryPrice: o.price });
    } else {
      const fillPrice = o.type === "limit" ? o.price : price;
      balance += o.quantity * fillPrice;
      let remaining = o.quantity;
      positions = positions
        .map((p) => {
          if (p.symbol !== symbol || remaining <= 0) return p;
          const sell = Math.min(p.quantity, remaining);
          remaining -= sell;
          return { ...p, quantity: p.quantity - sell };
        })
        .filter((p) => p.quantity > 1e-12);
    }
  }

  return { balance, positions, orders };
}

export function makeOrder(
  side: OrderSide,
  type: OrderType,
  price: number | null,
  quantity: number,
  symbol: string,
): Order {
  return {
    id: crypto.randomUUID(),
    symbol,
    side,
    type,
    price,
    quantity,
    createdAt: new Date().toLocaleString("es"),
    status: type === "market" ? "filled" : "open",
  };
}
