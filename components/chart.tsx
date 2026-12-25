"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";
import { useTheme } from "@/lib/use-theme";
import { INTERVAL_SECONDS } from "@/lib/intervals";

type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

function fmtCandleTime(ts: number, interval: string) {
  const d = new Date(ts * 1000);
  const dd = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
  const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (interval === "1d" || interval === "1w") return dd;
  return `${dd} ${hhmm}`;
}

function fmtPrice(v: number) {
  return v.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

function emaSeries(data: Candle[], period: number) {
  if (data.length < period) return [];
  const alpha = 2 / (period + 1);
  const values: (number | null)[] = new Array(data.length).fill(null);
  let prev = data.slice(0, period).reduce((s, c) => s + c.close, 0) / period;
  values[period - 1] = prev;
  for (let i = period; i < data.length; i++) {
    prev = alpha * data[i].close + (1 - alpha) * prev;
    values[i] = prev;
  }
  return data
    .map((c, i) =>
      values[i] == null
        ? null
        : { time: c.time as UTCTimestamp, value: values[i] as number },
    )
    .filter((p): p is { time: UTCTimestamp; value: number } => p != null);
}

export type EmaPoint = { time: number; value: number };

const DEFAULT_BARS = 60;

export default function Chart({
  data,
  support,
  livePrice,
  interval,
  ema50,
  ema200,
}: {
  data: Candle[];
  support?: number;
  livePrice?: number | null;
  interval: string;
  ema50?: EmaPoint[];
  ema200?: EmaPoint[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const theme = useTheme();
  const [hovered, setHovered] = useState<Candle | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const light = theme === "light";
    const textColor = light ? "#5b6270" : "#8b8f9c";
    const gridColor = light ? "#e8eaf0" : "#14141c";
    const borderColor = light ? "#dcdde3" : "#232330";
    const intraday = interval !== "1d" && interval !== "1w";

    const tickFormatter = (time: unknown) => {
      const d = new Date((time as number) * 1000);
      const dd = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
      const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      if (interval === "1m" || interval === "5m" || interval === "15m" || interval === "30m") {
        return hhmm;
      }
      if (interval === "1h" || interval === "4h") return `${dd} ${hhmm}`;
      return dd;
    };

    const timeFormatter = (time: unknown) => {
      const d = new Date((time as number) * 1000);
      return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    };

    const chart = createChart(container, {
      width: container.clientWidth || 800,
      height: container.clientHeight || 560,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor,
        fontFamily: "var(--font-geist-sans)",
      },
      localization: {
        locale: "es-VE",
        timeFormatter,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#3b82f6", width: 1, style: 3, labelBackgroundColor: "#2563eb" },
        horzLine: { color: "#3b82f6", width: 1, style: 3, labelBackgroundColor: "#2563eb" },
      },
      rightPriceScale: { borderColor },
      timeScale: {
        borderColor,
        rightOffset: 5,
        minBarSpacing: 1,
        timeVisible: intraday,
        secondsVisible: false,
        tickMarkFormatter: tickFormatter,
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    });

    series.setData(data.map((c) => ({ ...c, time: c.time as UTCTimestamp })));
    seriesRef.current = series;

    const ema50Data =
      ema50 && ema50.length
        ? ema50.map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
        : emaSeries(data, 50);
    const ema200Data =
      ema200 && ema200.length
        ? ema200.map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
        : emaSeries(data, 200);

    if (ema50Data.length) {
      chart.addSeries(LineSeries, { color: "#60a5fa", lineWidth: 1, title: "EMA50" }).setData(ema50Data);
    }
    if (ema200Data.length) {
      chart.addSeries(LineSeries, { color: "#f59e0b", lineWidth: 1, title: "EMA200" }).setData(ema200Data);
    }

    // Volumen en un pane separado (más aire, menos cargado)
    const volumeData = data.map((c) => ({
      time: c.time as UTCTimestamp,
      value: c.volume ?? 0,
      color: c.close >= c.open ? "rgba(34,197,94,0.5)" : "rgba(239,68,68,0.5)",
    }));
    const volumeSeries = chart.addSeries(
      HistogramSeries,
      { priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false },
      1,
    );
    volumeSeries.setData(volumeData);
    chart.panes()[1].setHeight(110);

    if (support) {
      series.createPriceLine({
        price: support,
        color: "#22c55e",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: "soporte",
      });
    }

    const byTime = new Map(data.map((c) => [c.time, c]));
    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHovered(null);
        return;
      }
      const c = byTime.get(param.time as number);
      setHovered(c ?? null);
    });

    chart.timeScale().setVisibleLogicalRange({
      from: Math.max(0, data.length - DEFAULT_BARS),
      to: data.length + 2,
    });
    chartRef.current = chart;

    const ro = new ResizeObserver(() => {
      const el = containerRef.current;
      if (!el) return;
      chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.unsubscribeCrosshairMove(() => {});
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [data, support, theme, interval, ema50, ema200]);

  // Actualizar la última vela en vivo con el precio del WebSocket.
  // Si los datos guardados están viejos, creamos una vela provisional en el
  // período actual en vez de deformar la última vela vieja (evita picos raros).
  useEffect(() => {
    if (livePrice == null || !seriesRef.current || data.length === 0) return;
    const last = data[data.length - 1];
    const seconds = INTERVAL_SECONDS[interval] ?? 86400;
    const bucket = Math.floor(Date.now() / 1000 / seconds) * seconds;

    if (last.time >= bucket) {
      seriesRef.current.update({
        time: last.time as UTCTimestamp,
        open: last.open,
        high: Math.max(last.high, livePrice),
        low: Math.min(last.low, livePrice),
        close: livePrice,
      });
    } else {
      seriesRef.current.update({
        time: bucket as UTCTimestamp,
        open: livePrice,
        high: livePrice,
        low: livePrice,
        close: livePrice,
      });
    }
  }, [livePrice, data, interval]);

  // Vela actual (última o provisional con precio en vivo) para la barra OHLC
  const current = (() => {
    if (!data.length) return null;
    const last = data[data.length - 1];
    if (livePrice == null) return last;
    const seconds = INTERVAL_SECONDS[interval] ?? 86400;
    // eslint-disable-next-line react-hooks/purity
    const bucket = Math.floor(Date.now() / 1000 / seconds) * seconds;
    if (last.time >= bucket) {
      return {
        ...last,
        high: Math.max(last.high, livePrice),
        low: Math.min(last.low, livePrice),
        close: livePrice,
      };
    }
    return { time: bucket, open: livePrice, high: livePrice, low: livePrice, close: livePrice };
  })();

  function zoom(factor: number) {
    const ts = chartRef.current?.timeScale();
    if (!ts) return;
    const range = ts.getVisibleLogicalRange();
    if (!range) return;
    const size = range.to - range.from;
    const newSize = Math.max(3, Math.round(size * factor));
    const center = (range.from + range.to) / 2;
    ts.setVisibleLogicalRange({
      from: center - newSize / 2,
      to: center + newSize / 2,
    });
  }

  function reset() {
    const ts = chartRef.current?.timeScale();
    if (!ts) return;
    ts.setVisibleLogicalRange({
      from: Math.max(0, data.length - DEFAULT_BARS),
      to: data.length + 2,
    });
  }

  const change = hovered && hovered.open ? ((hovered.close - hovered.open) / hovered.open) * 100 : 0;

  return (
    <div className="relative">
      {current && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums mb-2 px-1">
          <span className="text-muted">
            Vela <span className="text-fg font-medium">{fmtCandleTime(current.time, interval)}</span>
          </span>
          <span className="text-muted">
            Apertura <span className="text-fg font-medium">{fmtPrice(current.open)}</span>
          </span>
          <span className="text-muted">
            Máximo <span className="text-good font-medium">{fmtPrice(current.high)}</span>
          </span>
          <span className="text-muted">
            Mínimo <span className="text-bad font-medium">{fmtPrice(current.low)}</span>
          </span>
          <span className="text-muted">
            Cierre <span className="text-fg font-medium">{fmtPrice(current.close)}</span>
          </span>
        </div>
      )}

      <div className="relative">
        <div ref={containerRef} className="w-full h-[300px] sm:h-[420px] lg:h-[560px]" />

        {/* Tooltip OHLC del hover */}
        {hovered && (
          <div className="absolute top-2 left-2 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs tabular-nums bg-elevated/90 border border-line rounded-lg px-2 sm:px-3 py-1 sm:py-1.5 max-w-[calc(100%-4.5rem)] backdrop-blur">
            <span className="text-muted">
              Vela <span className="text-fg font-medium">{fmtCandleTime(hovered.time, interval)}</span>
            </span>
            <span className="text-muted">Apertura <span className="text-fg font-medium">{fmtPrice(hovered.open)}</span></span>
            <span className="text-muted">Máximo <span className="text-good font-medium">{fmtPrice(hovered.high)}</span></span>
            <span className="text-muted">Mínimo <span className="text-bad font-medium">{fmtPrice(hovered.low)}</span></span>
            <span className="text-muted">Cierre <span className="text-fg font-medium">{fmtPrice(hovered.close)}</span></span>
            <span className={change >= 0 ? "text-good font-medium" : "text-bad font-medium"}>
              {change >= 0 ? "+" : ""}{change.toFixed(2)}%
            </span>
          </div>
        )}

        <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
          <button type="button" onClick={() => zoom(0.6)} title="Acercar" className="p-1.5 rounded-md bg-elevated/80 border border-line text-muted hover:text-fg transition-colors cursor-pointer">
            <ZoomIn size={16} />
          </button>
          <button type="button" onClick={() => zoom(1.6)} title="Alejar" className="p-1.5 rounded-md bg-elevated/80 border border-line text-muted hover:text-fg transition-colors cursor-pointer">
            <ZoomOut size={16} />
          </button>
          <button type="button" onClick={reset} title="Restablecer" className="p-1.5 rounded-md bg-elevated/80 border border-line text-muted hover:text-fg transition-colors cursor-pointer">
            <Maximize size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
