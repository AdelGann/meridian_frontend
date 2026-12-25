"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { predictAuto, type AutoPrediction } from "@/lib/api";

const REFRESH: Record<string, { ms: number; label: string }> = {
  "1m": { ms: 5_000, label: "5 s" },
  "5m": { ms: 10_000, label: "10 s" },
  "15m": { ms: 20_000, label: "20 s" },
  "30m": { ms: 30_000, label: "30 s" },
  "1h": { ms: 60_000, label: "1 min" },
  "4h": { ms: 120_000, label: "2 min" },
  "1d": { ms: 300_000, label: "5 min" },
  "1w": { ms: 900_000, label: "15 min" },
};

function decimalsFor(v: number) {
  const a = Math.abs(v);
  if (a >= 100) return 2;
  if (a >= 1) return 4;
  return 6;
}

function fmtPrice(v?: number | null) {
  if (v == null) return "—";
  return `$${v.toLocaleString("en-US", { maximumFractionDigits: decimalsFor(v) })}`;
}

function pctText(from: number | null, to?: number | null) {
  if (from == null || from <= 0 || to == null) return "";
  const p = ((to - from) / from) * 100;
  return `${p >= 0 ? "+" : ""}${p.toFixed(2)}%`;
}

function pctProb(v?: number | null) {
  if (v == null) return "—";
  return `${(v * 100).toFixed(1)}%`;
}

export default function Predictor({
  symbol,
  interval,
  livePrice,
}: {
  symbol: string;
  interval: string;
  livePrice?: number | null;
}) {
  const [result, setResult] = useState<AutoPrediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const liveRef = useRef(livePrice);
  const inFlightRef = useRef(false);
  const genRef = useRef(0);
  const lastFetchRef = useRef(0);

  useEffect(() => {
    liveRef.current = livePrice;
  }, [livePrice]);

  const fetchData = useCallback(() => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    lastFetchRef.current = Date.now();
    const gen = genRef.current;
    setRefreshing(true);
    predictAuto(symbol, interval, liveRef.current ?? undefined)
      .then((r) => {
        if (gen !== genRef.current) return;
        setResult(r);
        setError(null);
      })
      .catch((e) => {
        if (gen !== genRef.current) return;
        setError(e instanceof Error ? e.message : "Error al predecir");
      })
      .finally(() => {
        if (gen !== genRef.current) return;
        inFlightRef.current = false;
        setRefreshing(false);
        setLoading(false);
      });
  }, [symbol, interval]);

  useEffect(() => {
    genRef.current += 1;
    inFlightRef.current = false;
    setResult(null);
    setError(null);
    setLoading(true);
    setRefreshing(false);
    fetchData();
    const cfg = REFRESH[interval] ?? { ms: 60_000, label: "1 min" };
    const id = setInterval(fetchData, cfg.ms);
    return () => clearInterval(id);
  }, [fetchData, interval]);

  // Refresco inmediato ante movimientos fuertes del precio en vivo
  useEffect(() => {
    if (livePrice == null || !result || result.price == null || result.price <= 0) return;
    const diff = Math.abs(livePrice - result.price) / result.price;
    if (diff >= 0.005 && Date.now() - lastFetchRef.current > 2000) {
      fetchData();
    }
  }, [livePrice, result, fetchData]);

  const refresh = REFRESH[interval] ?? { ms: 60_000, label: "1 min" };
  const price = result?.price ?? null;

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <h2 className="font-medium">Predicter — rango probable</h2>
          {(loading || refreshing) && <Loader2 size={14} className="animate-spin text-muted" />}
        </div>
        <span className="text-xs text-muted">
          {result
            ? `temporalidad ${result.interval?.toUpperCase()} · precio base ${fmtPrice(result.price)} · σ/hora (velas 1h) ${result.sigma_hour != null ? `${(result.sigma_hour * 100).toFixed(2)}%` : "—"} · bootstrap ${result.paths ?? "—"} rutas`
            : `temporalidad ${interval.toUpperCase()} · bootstrap histórico (Monte Carlo)`}
        </span>
      </div>

      {loading && !result && !error && (
        <p className="text-sm text-muted">Calculando…</p>
      )}

      {error && !result && <p className="text-sm text-bad">{error}</p>}

      {result && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-medium">Velas bajas y altas más probables para invertir</h3>
            <span className="text-xs text-muted">
              % respecto al precio actual · mediana (p50) del máximo/mínimo alcanzado
            </span>
          </div>

          {/* Vista móvil: tarjetas por plazo */}
          <div className="md:hidden flex flex-col gap-2">
            {result.horizons?.map((h) => {
              const max = h.max_reached;
              const min = h.min_reached;
              const potential =
                min?.p50 != null && max?.p50 != null && min.p50 > 0
                  ? ((max.p50 / min.p50) - 1) * 100
                  : null;
              return (
                <div key={h.key} className="rounded-lg border border-line bg-elevated/30 p-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-medium">{h.label}</span>
                    <span className="text-[10px] text-muted text-right">
                      base {h.base} · {h.steps} {h.steps === 1 ? "paso" : "pasos"} · n={h.n_candles ?? "—"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-bad font-medium mb-1">↓ Vela baja (comprar)</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-bad font-semibold text-sm tabular-nums">{fmtPrice(min?.p50)}</span>
                        <span className="px-1.5 py-0.5 rounded bg-bad/15 text-bad text-[10px] font-medium tabular-nums">
                          {pctText(price, min?.p50)}
                        </span>
                      </div>
                      <div className="text-[10px] text-muted mt-1 tabular-nums">
                        p25–p75: {fmtPrice(min?.p25)} – {fmtPrice(min?.p75)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-good font-medium mb-1">↑ Vela alta (vender)</div>
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <span className="text-good font-semibold text-sm tabular-nums">{fmtPrice(max?.p50)}</span>
                        <span className="px-1.5 py-0.5 rounded bg-good/15 text-good text-[10px] font-medium tabular-nums">
                          {pctText(price, max?.p50)}
                        </span>
                      </div>
                      <div className="text-[10px] text-muted mt-1 tabular-nums">
                        p25–p75: {fmtPrice(max?.p25)} – {fmtPrice(max?.p75)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-line flex items-center justify-between gap-2 text-xs">
                    <span className="text-accent font-semibold tabular-nums">
                      Potencial {potential != null ? `${potential >= 0 ? "+" : ""}${potential.toFixed(2)}%` : "—"}
                    </span>
                    <span className="tabular-nums whitespace-nowrap">
                      <span className="text-good font-medium">↑ {pctProb(h.close_above)}</span>
                      <span className="text-muted"> · </span>
                      <span className="text-bad font-medium">↓ {pctProb(h.close_below)}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm min-w-[780px]">
              <thead>
                <tr className="text-left text-muted border-b border-line align-bottom">
                  <th className="py-2 pr-3 font-medium">Plazo</th>
                  <th className="py-2 px-3 font-medium text-right">
                    <span className="text-bad">↓ Vela baja probable</span>
                    <div className="text-[11px] font-normal text-muted">comprar · precio y % de bajada</div>
                  </th>
                  <th className="py-2 px-3 font-medium text-right">
                    <span className="text-good">↑ Vela alta probable</span>
                    <div className="text-[11px] font-normal text-muted">vender · precio y % de subida</div>
                  </th>
                  <th className="py-2 px-3 font-medium text-right">
                    Potencial
                    <div className="text-[11px] font-normal text-muted">venta vs compra</div>
                  </th>
                  <th className="py-2 pl-3 font-medium text-right">
                    Vela alcista / bajista
                    <div className="text-[11px] font-normal text-muted">cierre vs precio actual</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.horizons?.map((h) => {
                  const max = h.max_reached;
                  const min = h.min_reached;
                  const potential =
                    min?.p50 != null && max?.p50 != null && min.p50 > 0
                      ? ((max.p50 / min.p50) - 1) * 100
                      : null;
                  return (
                    <tr key={h.key} className="border-b border-line/60 last:border-0">
                      <td className="py-2.5 pr-3 text-muted">
                        <div>{h.label}</div>
                        <div className="text-[10px] text-muted/80">
                          base {h.base} · {h.steps} {h.steps === 1 ? "paso" : "pasos"} · n={h.n_candles ?? "—"}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-bad font-semibold">{fmtPrice(min?.p50)}</span>
                          <span className="px-1.5 py-0.5 rounded-md bg-bad/15 text-bad text-xs font-medium">
                            {pctText(price, min?.p50)}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted mt-1">
                          p25–p75: {fmtPrice(min?.p25)} ({pctText(price, min?.p25)}) –{" "}
                          {fmtPrice(min?.p75)} ({pctText(price, min?.p75)})
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-good font-semibold">{fmtPrice(max?.p50)}</span>
                          <span className="px-1.5 py-0.5 rounded-md bg-good/15 text-good text-xs font-medium">
                            {pctText(price, max?.p50)}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted mt-1">
                          p25–p75: {fmtPrice(max?.p25)} ({pctText(price, max?.p25)}) –{" "}
                          {fmtPrice(max?.p75)} ({pctText(price, max?.p75)})
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {potential != null ? (
                          <span
                            className="px-2 py-0.5 rounded-md bg-primary/15 text-accent text-xs font-semibold"
                            title="Recorrido desde el mínimo probable (compra) hasta el máximo probable (venta)"
                          >
                            {potential >= 0 ? "+" : ""}
                            {potential.toFixed(2)}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-xs whitespace-nowrap">
                        <span className="text-good font-medium">↑ {pctProb(h.close_above)}</span>
                        <span className="text-muted"> · </span>
                        <span className="text-bad font-medium">↓ {pctProb(h.close_below)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] sm:text-xs text-muted">
            «Vela baja/alta probable» = mediana (p50) del mínimo/máximo que alcanza cada ruta
            simulada en ese plazo (~50% de las rutas llegan al menos a ese nivel); el rango
            p25–p75 muestra su dispersión. «Potencial» = recorrido del mínimo probable
            (compra) al máximo probable (venta) — no garantiza el orden de toque ni incluye
            comisiones. «Vela alcista/bajista» = probabilidad de que al final del plazo el
            precio cierre por arriba/abajo del precio actual. Simulación: base 1m para 1
            minuto y base 1h para 1 hora a 1 mes (mismas trayectorias, checkpoints
            1/24/168/720), muestreo por ventana de sesión ±1 h, σ/hora con velas 1h y deriva
            amortiguada según plazo. Se actualiza en tiempo real según la temporalidad (
            {interval} → cada {refresh.label}) con el precio en vivo y ante movimientos
            fuertes. Motor: bootstrap histórico (Monte Carlo, {result.paths ?? "—"} rutas).
            No es certeza ni asesoría financiera.
          </p>
        </>
      )}
    </div>
  );
}
