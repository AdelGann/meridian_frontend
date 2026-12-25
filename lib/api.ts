import type {
  Score,
  Candle,
  MarketSymbol,
  Ticker,
  Prediction,
  AutoPrediction,
  HorizonPrediction,
  TargetInfo,
  NewsArticle,
  AuthUser,
  AuthResponse,
  IndicatorSeries,
} from "./types";

export type {
  Score,
  Candle,
  MarketSymbol,
  Ticker,
  Prediction,
  AutoPrediction,
  HorizonPrediction,
  TargetInfo,
  NewsArticle,
  AuthUser,
  AuthResponse,
  IndicatorSeries,
};

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const SYMBOL_NAMES: Record<string, string> = {
  SOLUSDT: "Solana",
  ETHUSDT: "Ethereum",
  LINKUSDT: "Chainlink",
  AVAXUSDT: "Avalanche",
  BTCUSDT: "Bitcoin",
  BNBUSDT: "BNB",
};

export async function getSymbols(quote = "USDT"): Promise<MarketSymbol[]> {
  const res = await fetch(`${API_URL}/api/v1/market/symbols?quote=${quote}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getTickers(quote = "USDT"): Promise<Ticker[]> {
  const res = await fetch(`${API_URL}/api/v1/market/tickers?quote=${quote}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getFuturesTickers(quote = "USDT"): Promise<Ticker[]> {
  const res = await fetch(`${API_URL}/api/v1/market/futures?quote=${quote}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getStocks(): Promise<Ticker[]> {
  const res = await fetch(`${API_URL}/api/v1/market/stocks`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getScreener(): Promise<Score[]> {
  const res = await fetch(`${API_URL}/api/v1/quant/screener`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getScore(symbol: string, interval = "1d"): Promise<Score> {
  const res = await fetch(`${API_URL}/api/v1/quant/score/${symbol}?interval=${interval}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function getCandles(
  symbol: string,
  interval = "1d",
  limit = 200,
): Promise<Candle[]> {
  const res = await fetch(
    `${API_URL}/api/v1/market/candles?symbol=${symbol}&interval=${interval}&limit=${limit}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const GOOGLE_AUTH_URL = `${API_URL}/api/v1/auth/google`;

async function errorDetail(res: Response): Promise<string> {
  let detail = `HTTP ${res.status}`;
  try {
    const body = await res.json();
    if (typeof body?.detail === "string") detail = body.detail;
    else if (Array.isArray(body?.detail) && body.detail[0]?.msg) detail = body.detail[0].msg;
  } catch {}
  return detail;
}

export type AuthConfig = {
  google_enabled: boolean;
  dev_login_enabled?: boolean;
  dev_admin_email?: string | null;
};

export async function getAuthConfig(): Promise<AuthConfig> {
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/config`, { cache: "no-store" });
    if (!res.ok) return { google_enabled: false };
    return res.json();
  } catch {
    return { google_enabled: false };
  }
}

export async function devLogin(): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/dev-login`, { method: "POST" });
  if (!res.ok) throw new Error(await errorDetail(res));
  return res.json();
}

export async function registerUser(data: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await errorDetail(res));
  return res.json();
}

export async function loginUser(data: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await errorDetail(res));
  return res.json();
}

export async function getMe(token: string): Promise<AuthUser> {
  const res = await fetch(`${API_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await errorDetail(res));
  return res.json();
}

export async function getSeries(
  symbol: string,
  interval = "1d",
  limit = 300,
): Promise<IndicatorSeries> {
  const res = await fetch(
    `${API_URL}/api/v1/quant/series/${symbol}?interval=${interval}&limit=${limit}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function predictAuto(
  symbol: string,
  interval: string,
  livePrice?: number | null,
): Promise<AutoPrediction> {
  const qs = new URLSearchParams({ interval });
  if (livePrice != null && livePrice > 0) qs.set("live_price", String(livePrice));
  const res = await fetch(
    `${API_URL}/api/v1/quant/predict/${symbol}/auto?${qs}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error(await errorDetail(res));
  const data: AutoPrediction = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

export async function refreshCandles(
  symbol: string,
  interval = "1d",
  limit = 500,
): Promise<void> {
  const res = await fetch(`${API_URL}/api/v1/market/candles/fetch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol, interval, limit }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function getNews(symbol?: string, limit = 60): Promise<NewsArticle[]> {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (symbol) qs.set("symbol", symbol);
  const res = await fetch(`${API_URL}/api/v1/ml/news?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function predictTarget(params: {
  symbol: string;
  interval: "1h" | "5m";
  hours: number;
  target?: number;
  target_pct?: number;
}): Promise<Prediction> {
  const qs = new URLSearchParams({ interval: params.interval, hours: String(params.hours) });
  if (params.target != null) qs.set("target", String(params.target));
  if (params.target_pct != null) qs.set("target_pct", String(params.target_pct));
  const res = await fetch(`${API_URL}/api/v1/quant/predict/${params.symbol}?${qs}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : detail;
    } catch {}
    throw new Error(detail);
  }
  const data: Prediction = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}
