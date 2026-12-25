// Tipados centralizados del frontend

export type AuthUser = {
  id: number;
  email: string;
  name: string;
  avatarUrl?: string | null;
  role?: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: AuthUser;
};

// ----- API -----
export type MarketSymbol = {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
};

export type Ticker = {
  symbol: string;
  baseAsset: string;
  price: number;
  change_24h: number;
  quoteVolume: number;
};

export type Score = {
  symbol: string;
  price?: number | null;
  change_24h?: number | null;
  score: number;
  rsi: number;
  ema200: number;
  ema_state?: string | null;
  support?: number | null;
  dist_support?: number | null;
  support_touches?: number | null;
  resistance?: number | null;
  dist_resistance?: number | null;
  resistance_touches?: number | null;
  rsi_divergence?: boolean | null;
  macd_line?: number | null;
  macd_signal?: number | null;
  macd_hist?: number | null;
  bb_upper?: number | null;
  bb_middle?: number | null;
  bb_lower?: number | null;
  action: "BUY" | "WAIT";
  error?: string | null;
  trend_score?: number | null;
  support_score?: number | null;
  rsi_score?: number | null;
  volume_score?: number | null;
  eta_candles?: number | null;
  eta_hours?: number | null;
  eta_target?: number | null;
};

export type SeriesPoint = {
  openTime: string;
  ema50?: number | null;
  ema200?: number | null;
};

export type IndicatorSeries = {
  symbol: string;
  interval: string;
  points: SeriesPoint[];
  error?: string | null;
};

export type TargetInfo = {
  target?: number | null;
  target_source?: string | null;
  distance_pct?: number | null;
};

export type HorizonSide = {
  prob_touch?: number | null;
  prob_close?: number | null;
  prob_first?: number | null;
};

export type PeriodTargets = {
  window_interval: string;
  candles: number;
  high?: TargetInfo | null;
  low?: TargetInfo | null;
};

export type ReachedQuantiles = {
  p25: number;
  p50: number;
  p75: number;
};

export type HorizonPrediction = {
  key: string;
  label: string;
  hours?: number | null;
  base?: string | null;
  steps?: number | null;
  n_candles?: number | null;
  range_low?: number | null;
  range_high?: number | null;
  max_reached?: ReachedQuantiles | null;
  min_reached?: ReachedQuantiles | null;
  close_above?: number | null;
  close_below?: number | null;
  up?: HorizonSide | null;
  down?: HorizonSide | null;
  period_high?: HorizonSide | null;
  period_low?: HorizonSide | null;
  prob_none?: number | null;
  extreme_none?: number | null;
};

export type AutoPrediction = {
  symbol: string;
  interval?: string | null;
  price?: number | null;
  sigma?: number | null;
  sigma_hour?: number | null;
  up?: TargetInfo | null;
  down?: TargetInfo | null;
  period?: PeriodTargets | null;
  horizons?: HorizonPrediction[] | null;
  paths?: number | null;
  method?: string | null;
  error?: string | null;
};

export type Prediction = {
  symbol: string;
  interval?: string | null;
  price?: number | null;
  target?: number | null;
  target_mode?: "absolute" | "relative" | null;
  direction?: "up" | "down" | null;
  distance_pct?: number | null;
  horizon_hours?: number | null;
  horizon_candles?: number | null;
  sigma?: number | null;
  prob_touch?: number | null;
  prob_close?: number | null;
  method?: string | null;
  error?: string | null;
};

export type Candle = {
  symbol: string;
  interval: string;
  openTime: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

// ----- Gráfico -----
export type ChartCandle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

// ----- Mock / dominio -----
export type Asset = {
  symbol: string;
  name: string;
  price: number;
  rsi: number;
  distSupport: number;
  emaState: "above" | "below";
  score: number;
  action: "BUY" | "WAIT";
};

export type Signal = {
  symbol: string;
  score: number;
  action: "BUY" | "WAIT";
  createdAt: string;
  hit: boolean | null;
};

export type NewsItem = {
  title: string;
  source: string;
  time: string;
  sentiment: "positivo" | "negativo" | "neutral";
  tag: string;
};

export type NewsArticle = {
  title: string;
  source: string;
  url: string;
  published_at: string;
  sentiment: "positivo" | "negativo" | "neutral";
  score: number;
  tag: string;
};

export type Trade = {
  symbol: string;
  side: "LONG";
  entry: number;
  exit: number;
  size: number;
  result: number;
  closedAt: string;
};

// ----- Trading (paper) -----
export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit" | "stop" | "tp";
export type OrderStatus = "open" | "filled" | "canceled";

export type Position = {
  id: string;
  symbol: string;
  quantity: number;
  entryPrice: number;
};

export type Order = {
  id: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  price: number | null;
  quantity: number;
  createdAt: string;
  status: OrderStatus;
};

export type Account = {
  balance: number;
  positions: Position[];
  orders: Order[];
};

// ----- Backtesting -----
export type Backtest = {
  id: string;
  symbol: string;
  tp: number;
  sl: number;
  winRate: number;
  profitFactor: number;
  drawdown: number;
  totalReturn: number;
  trades: number;
  createdAt: string;
};

// ----- Calculadora OCO -----
export type OcoCalc = {
  id: string;
  capital: number;
  entry: number;
  support2: number;
  stop: number;
  tp10: number;
  tp15: number;
  createdAt: string;
};

// ----- Analítica -----
export type AnalyticsEvent = {
  id: string;
  date: string;
  label: string;
  type: "operación" | "señal";
  result: number;
  won: boolean;
};
