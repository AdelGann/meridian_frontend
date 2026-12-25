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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Screener</h1>
          <p className="text-xs sm:text-sm text-muted mt-1">Todos los activos de Binance, con Score en tus favoritos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => setOpenSelector(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-line text-xs sm:text-sm text-muted hover:text-fg hover:border-accent transition-colors"
          >
            <Star size={14} className="text-warn" fill="currentColor" />
            Favoritos ({favorites.length})
          </button>
          <span className={`w-2 h-2 rounded-full ${wsConnected ? "bg-good" : "bg-warn"}`} />
          <span className="text-xs sm:text-sm text-muted">
            {wsConnected ? "en vivo (WS)" : live ? "sin tiempo real" : "cargando…"}
          </span>
        </div>
      </div>

      <FavoritesSelector open={openSelector} onClose={() => setOpenSelector(false)} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6">
        {[
          { label: "Activos", value: String(rows.length) },
          { label: "Señales BUY", value: String(withScore.filter((r) => r.action === "BUY").length) },
          { label: "Mejor score", value: withScore.length ? String(Math.max(...withScore.map((r) => r.score!))) : "—" },
          { label: "Sobre EMA200", value: String(withScore.filter((r) => r.emaState === "above").length) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="text-xl sm:text-2xl font-semibold tabular-nums text-accent">{s.value}</div>
            <div className="text-[11px] sm:text-xs text-muted mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center mb-3 sm:mb-4">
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
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          {scoresLoading && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <Loader2 size={13} className="animate-spin" /> cargando {interval.toUpperCase()}…
            </span>
          )}
          <span className="hidden md:inline text-xs text-muted">
            timeframe de los indicadores
          </span>
          <IndicatorsHelp className="ml-auto sm:ml-2" />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 mb-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                tab === t.key ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar activo o símbolo…"
            className="w-full rounded-lg bg-surface border border-line pl-9 pr-3 py-1.5 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Vista móvil: cards */}
      <div className="md:hidden flex flex-col gap-2">
        {isFutures && loadingStocks && filtered.length === 0 ? (
          <p className="text-center text-sm text-muted py-8">Cargando activos…</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-muted py-8">Sin resultados.</p>
        ) : (
          filtered.slice(0, 100).map((a) => {
            const s = semaforo(a.distSupport);
            const t = triggerPrices(a);
            const content = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium truncate">{a.name}</span>
                      <span className="text-xs text-muted">{a.symbol}</span>
                      {isFutures && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/15 text-accent">Bolsa</span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted mt-1 tabular-nums">
                      RSI {a.rsi ?? "—"} · {s.label}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-medium tabular-nums">
                      {a.price ? a.price.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—"}
                    </div>
                    {a.change24h !== null && (
                      <div className={`text-[11px] tabular-nums ${a.change24h >= 0 ? "text-good" : "text-bad"}`}>
                        {a.change24h >= 0 ? "+" : ""}{a.change24h.toFixed(2)}%
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-start justify-between gap-2">
                  <span className={`inline-block min-w-[2.5rem] text-center px-2 py-0.5 rounded-md border text-xs tabular-nums ${scoreBadge(a.score)}`}>
                    {a.score ?? "—"}
                  </span>
                  <div className="text-right">
                    {a.action === "BUY" ? (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-good/15 text-good">BUY</span>
                    ) : a.action === "WAIT" ? (
                      <>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-elevated text-muted">WAIT</span>
                        {t && (
                          <div className="text-[10px] text-muted tabular-nums mt-1">
                            compra ~${t.buy.toLocaleString("en-US", { maximumFractionDigits: 4 })} · venta ~${t.sell.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </div>
                </div>
              </>
            );
            const cls = "rounded-xl border border-line bg-surface p-3.5 active:bg-elevated/60";
            return isFutures ? (
              <div key={a.symbol} className={cls}>{content}</div>
            ) : (
              <Link key={a.symbol} href={`/screener/${a.symbol}`} className={cls}>{content}</Link>
            );
          })
        )}
      </div>

      {/* Vista escritorio: tabla */}
      <div className="hidden md:block rounded-xl border border-line overflow-x-auto bg-surface">
        <table className="w-full text-sm min-w-[820px]">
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

      <p className="text-[11px] sm:text-xs text-muted mt-3 sm:mt-4">
        Mostrando {Math.min(filtered.length, 100)} de {filtered.length}. Agregá un activo a favoritos para ver su Score.
      </p>
    </div>
  );
}
