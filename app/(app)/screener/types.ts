export type Row = {
  symbol: string;
  name: string;
  price: number;
  change24h: number | null;
  rsi: number | null;
  distSupport: number | null;
  support: number | null;
  resistance: number | null;
  emaState: string | null;
  score: number | null;
  action: "BUY" | "WAIT" | null;
};
