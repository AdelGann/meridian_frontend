"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import Chart from "@/components/chart";
import ChartLegend from "@/components/chart-legend";
import NewsBoard from "@/components/news-board";
import Predictor from "@/components/predictor";
import IndicatorsHelp from "@/components/indicators-help";
import { getScore, getCandles, getSeries, refreshCandles, type Score } from "@/lib/api";
import { useScreenerSocket } from "@/lib/use-screener-ws";
import { INTERVALS, toChart, buildBreakdown, buildMetrics, buildIndicators, etaLabel } from "./logic";
import type { ChartCandle } from "./types";

export default function SymbolDetail({ symbol }: { symbol: string }) {
  const [interval, setTimeframe] = useState<(typeof INTERVALS)[number]>("1d");
  const [score, setScore] = useState<Score | null>(null);
  const [data, setData] = useState<ChartCandle[]>([]);
  const [support, setSupport] = useState<number | undefined>(undefined);
  const [ema50, setEma50] = useState<{ time: number; value: number }[]>([]);
  const [ema200, setEma200] = useState<{ time: number; value: number }[]>([]);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [liveChange, setLiveChange] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);

  // WS: actualiza el score y el desglose en tiempo real del intervalo elegido
  const wsConnected = useScreenerSocket((scores) => {
    const s = scores.find((x) => x.symbol === symbol);
    if (s) {
      setScore(s);
      if (s.support) setSupport(s.support);
    }
  }, interval);

  useEffect(() => {
    let active = true;
    setScore(null);
    setSupport(undefined);
    setEma50([]);
    setEma200([]);
    setLoading(true);
    (async () => {
      // Refrescar velas al entrar/cambiar de timeframe (evita datos viejos y picos raros)
      await refreshCandles(symbol, interval, 500).catch(() => {});
      if (!active) return;
      await Promise.allSettled([
        getScore(symbol, interval).then((s) => {
          if (!active || s.error) return;
          setScore(s);
          if (s.support) setSupport(s.support);
        }),
        getCandles(symbol, interval, 300).then((c) => {
          if (active && c.length >= 5) setData(toChart(c));
        }),
        getSeries(symbol, interval, 300).then((s) => {
          if (!active || s.error) return;
          const toSec = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
          setEma50(
            s.points
              .filter((p) => p.ema50 != null)
              .map((p) => ({ time: toSec(p.openTime), value: p.ema50 as number })),
          );
          setEma200(
            s.points
              .filter((p) => p.ema200 != null)
              .map((p) => ({ time: toSec(p.openTime), value: p.ema200 as number })),
          );
        }),
      ]);
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [symbol, interval]);

  useEffect(() => {
    let ws: WebSocket;
    let reconnect: ReturnType<typeof setTimeout>;
    const connect = () => {
      ws = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@ticker`);
      ws.onmessage = (e) => {
        const t = JSON.parse(e.data);
        setLivePrice(parseFloat(t.c));
        setLiveChange(parseFloat(t.P));
        setLive(true);
      };
      ws.onclose = () => {
        setLive(false);
        reconnect = setTimeout(connect, 3000);
      };
      ws.onerror = () => ws.close();
    };
    connect();
    return () => {
      clearTimeout(reconnect);
      ws?.close();
    };
  }, [symbol]);

  const rsi = score?.rsi ?? null;
  const price = livePrice ?? score?.price ?? null;
  const change24h = liveChange ?? score?.change_24h ?? null;
  const finalScore = score?.score ?? null;
  const action = score?.action ?? null;
  const emaState = score?.ema_state ?? null;

  const breakdown = buildBreakdown(score);
  const metrics = buildMetrics(score, rsi, emaState, change24h);
  const indicators = buildIndicators(score, data);
  const eta = etaLabel(score);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5 sm:mb-6">
        <div>
          <h1 className="text-base sm:text-xl font-semibold tracking-tight text-muted">
            {symbol} <span className="text-sm font-normal">· {interval.toUpperCase()}</span>
          </h1>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-3xl sm:text-4xl font-semibold tabular-nums tracking-tight">
              {price !== null ? `$${price.toLocaleString("en-US", { maximumFractionDigits: 4 })}` : "—"}
            </span>
            {change24h !== null && (
              <span className={`text-lg font-medium tabular-nums ${change24h >= 0 ? "text-good" : "text-bad"}`}>
                {change24h >= 0 ? "+" : ""}
                {change24h.toFixed(2)}% <span className="text-xs text-muted">24h</span>
              </span>
            )}
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className={`w-2 h-2 rounded-full ${live ? "bg-good" : "bg-warn"}`} />
              {live ? "en vivo" : "sin conexión"}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums">{finalScore ?? "—"}</div>
          <div className="text-xs text-muted">Score</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4 sm:mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {INTERVALS.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                interval === tf ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"
              }`}
            >
              {tf.toUpperCase()}
            </button>
          ))}
          {loading && (
            <span className="flex items-center gap-1.5 text-xs text-muted ml-1 sm:ml-3 shrink-0">
              <Loader2 size={14} className="animate-spin" /> cargando {interval.toUpperCase()}…
            </span>
          )}
        </div>
        <div className="sm:ml-auto shrink-0">
          <IndicatorsHelp />
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 mb-5 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <h2 className="font-medium">Desglose del Score · {interval.toUpperCase()}</h2>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              {loading ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <span className={`w-2 h-2 rounded-full ${wsConnected ? "bg-good" : "bg-warn"}`} />
              )}
              {loading ? "cargando…" : wsConnected ? "en vivo (WS)" : "snapshot"}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Acción sugerida</span>
              <span className={`px-3 py-1 rounded-lg text-sm font-medium ${action === "BUY" ? "bg-good/15 text-good" : "bg-elevated text-muted"}`}>
                {action ?? "—"}
              </span>
            </div>
            {eta && (
              <span
                className="text-xs text-muted tabular-nums"
                title="Tiempo característico por volatilidad: (ln(objetivo/precio)/σ)² velas × duración del timeframe. Es una estimación, no una promesa."
              >
                {eta}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-5">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-lg bg-elevated/50 px-3 py-2">
              <div className="text-xs text-muted">{m.label}</div>
              <div className={`text-sm font-medium tabular-nums ${m.color}`}>{m.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {breakdown.map((b) => {
            const v = b.value;
            const barColor = v == null ? "" : v >= 50 ? "bg-good" : v >= 25 ? "bg-warn" : "bg-bad";
            return (
              <div key={b.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted">{b.label}</span>
                    <span className="tabular-nums">{v != null ? `${v.toFixed(1)}/100` : "—"}</span>
                  </div>
                <div className="h-2 rounded-full bg-elevated overflow-hidden">
                  {v != null ? (
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${v}%` }} />
                  ) : (
                    <div className="h-full w-full bg-elevated animate-pulse" />
                  )}
                </div>
                <div className="text-xs text-muted mt-1">
                  {b.hint} · peso {(b.weight * 100).toFixed(0)}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3 sm:p-4 relative">
        <Chart data={data} support={support} livePrice={livePrice} interval={interval} ema50={ema50} ema200={ema200} />
        <ChartLegend />
        {loading && (
          <div className="absolute inset-0 rounded-xl bg-surface/70 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <span className="flex items-center gap-2 text-sm text-muted">
              <Loader2 size={16} className="animate-spin" /> Cargando velas de {interval.toUpperCase()}…
            </span>
          </div>
        )}
      </div>

      <div className="mt-5 sm:mt-6">
        <Predictor symbol={symbol} interval={interval} livePrice={livePrice} />
      </div>

      <div className="mt-5 sm:mt-6 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-medium mb-4">Indicadores · {interval.toUpperCase()}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {indicators.map((m) => (
            <div key={m.label} className="rounded-lg bg-elevated/50 px-3 py-2">
              <div className="text-xs text-muted">{m.label}</div>
              <div className={`text-sm font-medium tabular-nums ${m.color}`}>{m.value}</div>
              {m.sub && <div className="text-xs text-muted mt-0.5">{m.sub}</div>}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 sm:mt-6 rounded-xl border border-line p-4 sm:p-6">
        <NewsBoard symbol={symbol} />
      </div>
    </div>
  );
}
