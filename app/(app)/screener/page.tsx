"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Star, Search, Loader2 } from "lucide-react";
import { getScore, getTickers, getStocks, type Ticker, type Score } from "@/lib/api";
import { useLocalStorage } from "@/lib/use-local-storage";
import { DEFAULT_FAVORITES } from "@/lib/favorites";
import { useScreenerSocket } from "@/lib/use-screener-ws";
import { INTERVALS, type Interval } from "@/lib/intervals";
import FavoritesSelector from "@/components/favorites-selector";
import IndicatorsHelp from "@/components/indicators-help";
import { semaforo, scoreBadge, buildRows, sortTickers, triggerPrices } from "./logic";
import type { Row } from "./types";

const TABS = [
  { key: "favoritos", label: "Favoritos" },
  { key: "criptos", label: "Criptos" },
  { key: "activos", label: "Activos" },
] as const;

export default function ScreenerPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [futuresRows, setFuturesRows] = useState<Row[]>([]);
  const [loadingStocks, setLoadingStocks] = useState(false);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("favoritos");
  const [interval, setTimeframe] = useState<Interval>("1d");
  const [openSelector, setOpenSelector] = useState(false);
  const [favorites] = useLocalStorage<string[]>("meridian:favorites", DEFAULT_FAVORITES);
  const tickersRef = useRef<Ticker[]>([]);
  const scoresRef = useRef<Record<string, Score>>({});

  // WebSocket: el backend empuja scores/action y las filas se actualizan en tiempo real
  const wsConnected = useScreenerSocket((scores) => {
    for (const s of scores) if (!s.error) scoresRef.current[s.symbol] = s;
    setRows(buildRows(tickersRef.current, Object.values(scoresRef.current)));
  }, interval);

  useEffect(() => {
    let active = true;
    getTickers()
      .then((tickers: Ticker[]) => {
        if (!active) return;
        const sorted = sortTickers(tickers, favorites);
        tickersRef.current = sorted;
        setRows(buildRows(sorted, Object.values(scoresRef.current)));
        setLive(true);
      })
      .catch(() => setLive(false));

    setLoadingStocks(true);
    getStocks()
      .then((tickers: Ticker[]) => {
        if (active) setFuturesRows(buildRows(tickers, []));
      })
      .catch(() => {})
      .finally(() => setLoadingStocks(false));
    return () => {
      active = false;
    };
  }, [favorites]);

  useEffect(() => {
    let active = true;
    scoresRef.current = {};
    setRows(buildRows(tickersRef.current, []));
    if (!favorites.length) {
      setScoresLoading(false);
      return;
    }
    setScoresLoading(true);
    Promise.all(favorites.map((s) => getScore(s, interval)))
      .then((scores) => {
        if (!active) return;
        for (const s of scores) if (!s.error) scoresRef.current[s.symbol] = s;
        setRows(buildRows(tickersRef.current, Object.values(scoresRef.current)));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setScoresLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favorites, interval]);

  const favSet = useMemo(() => new Set(favorites), [favorites]);
  const isFutures = tab === "activos";

  const filtered = useMemo(() => {
    let list =
      tab === "activos"
        ? futuresRows
        : tab === "favoritos"
          ? rows.filter((r) => favSet.has(r.symbol))
          : rows;
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => r.symbol.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
    }
    return list;
  }, [rows, futuresRows, tab, query, favSet]);

  const withScore = rows.filter((r) => r.score !== null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Screener</h1>
          <p className="text-sm text-muted mt-1">Todos los activos de Binance, con Score en tus favoritos.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOpenSelector(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-line text-sm text-muted hover:text-fg hover:border-accent transition-colors"
          >
            <Star size={14} className="text-warn" fill="currentColor" />
            Favoritos ({favorites.length})
          </button>
          <span className={`w-2 h-2 rounded-full ${wsConnected ? "bg-good" : "bg-warn"}`} />
          <span className="text-sm text-muted">
            {wsConnected ? "en vivo (WS)" : live ? "sin tiempo real" : "cargando…"}
          </span>
        </div>
      </div>

      <FavoritesSelector open={openSelector} onClose={() => setOpenSelector(false)} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Activos", value: String(rows.length) },
          { label: "Señales BUY", value: String(withScore.filter((r) => r.action === "BUY").length) },
          { label: "Mejor score", value: withScore.length ? String(Math.max(...withScore.map((r) => r.score!))) : "—" },
          { label: "Sobre EMA200", value: String(withScore.filter((r) => r.emaState === "above").length) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-surface p-4">
            <div className="text-2xl font-semibold tabular-nums text-accent">{s.value}</div>
            <div className="text-xs text-muted mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1 mb-4">
        {INTERVALS.map((tf) => (
          <button
            key={tf}
            onClick={() => setTimeframe(tf)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              interval === tf ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"
            }`}
          >
            {tf.toUpperCase()}
          </button>
        ))}
        <span className="text-xs text-muted ml-2">timeframe de los indicadores</span>
        {scoresLoading && (
          <span className="flex items-center gap-1.5 text-xs text-muted ml-3">
            <Loader2 size={13} className="animate-spin" /> cargando {interval.toUpperCase()}…
          </span>
        )}
        <div className="ml-auto">
          <IndicatorsHelp />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.key ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar activo o símbolo…"
            className="w-full rounded-lg bg-surface border border-line pl-9 pr-3 py-1.5 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <div className="rounded-xl border border-line overflow-hidden bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface text-muted text-left">
              <th className="px-4 py-3 font-medium">Activo</th>
              <th className="px-4 py-3 font-medium text-right">Precio</th>
              <th className="px-4 py-3 font-medium text-right">Cambio 24h</th>
              <th className="px-4 py-3 font-medium text-right">RSI</th>
              <th className="px-4 py-3 font-medium text-right" title="% que el precio está por encima del soporte más cercano">Sobre soporte</th>
              <th className="px-4 py-3 font-medium text-right">Score</th>
              <th className="px-4 py-3 font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            {isFutures && loadingStocks && filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">
                  Cargando activos… (la primera vez puede tardar unos segundos)
                </td>
              </tr>
            ) : filtered.slice(0, 100).map((a) => {
              const s = semaforo(a.distSupport);
              return (
                <tr key={a.symbol} className="border-t border-line hover:bg-elevated/50 transition-colors">
                  <td className="px-4 py-3">
                    {isFutures ? (
                      <>
                        <span className="font-medium">{a.name}</span>
                        <span className="text-muted ml-2 text-xs">{a.symbol}</span>
                        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/15 text-accent">Bolsa</span>
                      </>
                    ) : (
                      <>
                        <Link href={`/screener/${a.symbol}`} className="hover:text-accent">
                          <span className="font-medium">{a.name}</span>
                        </Link>
                        <span className="text-muted ml-2 text-xs">{a.symbol}</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {a.price ? a.price.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {a.change24h !== null ? (
                      <span className={a.change24h >= 0 ? "text-good" : "text-bad"}>
                        {a.change24h >= 0 ? "+" : ""}{a.change24h.toFixed(2)}%
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.rsi ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={s.cls}>{s.label}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-block min-w-[2.5rem] text-center px-2 py-0.5 rounded-md border tabular-nums ${scoreBadge(a.score)}`}>
                      {a.score ?? "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {a.action === "BUY" ? (
                      <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-good/15 text-good">BUY</span>
                    ) : a.action === "WAIT" ? (
                      <div className="flex flex-col gap-1">
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-elevated text-muted w-fit">WAIT</span>
                        {(() => {
                          const t = triggerPrices(a);
                          return t ? (
                            <span className="text-[11px] text-muted tabular-nums whitespace-nowrap">
                              compra ~${t.buy.toLocaleString("en-US", { maximumFractionDigits: 4 })} · venta ~${t.sell.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                            </span>
                          ) : null;
                        })()}
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted mt-4">
        Mostrando {Math.min(filtered.length, 100)} de {filtered.length}. Agregá un activo a favoritos para ver su Score.
      </p>
    </div>
  );
}
