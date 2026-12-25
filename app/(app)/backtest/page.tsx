"use client";

import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import { Target, Scale, TrendingDown, TrendingUp, Activity, Play, Save } from "lucide-react";
import { useLocalStorage } from "@/lib/use-local-storage";
import { backtestSchema, zodValidator } from "@/lib/validation";
import { runBacktest } from "@/lib/logic/backtest";
import type { Backtest } from "@/lib/types";

const SYMBOLS = ["ETHUSDT", "SOLUSDT", "LINKUSDT", "AVAXUSDT", "BTCUSDT", "BNBUSDT"];
const inputClass =
  "rounded-lg bg-ink border border-line px-3 py-2 text-sm outline-none focus:border-accent transition-colors";

function tone(value: number, good: number, bad: number) {
  return value >= good ? "text-good" : value <= bad ? "text-bad" : "text-warn";
}

export default function BacktestPage() {
  const [current, setCurrent] = useState<Backtest | null>(null);
  const [history, setHistory] = useLocalStorage<Backtest[]>("meridian:backtests", []);

  function run(values: { symbol: string; tp: number; sl: number }) {
    setCurrent(runBacktest(values.symbol, Number(values.tp) || 0, Number(values.sl) || 0));
  }

  function save() {
    if (current) setHistory((h) => [current, ...h]);
  }

  function remove(id: string) {
    setHistory((h) => h.filter((b) => b.id !== id));
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Backtesting</h1>
        <p className="text-sm text-muted mt-1">Simulá tu estrategia sobre el histórico y guardá los resultados.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
        {/* Configuración */}
        <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-4 sm:p-6">
          <h2 className="font-medium mb-4">Configuración</h2>
          <Formik
            initialValues={{ symbol: "ETHUSDT", tp: 10, sl: 3 }}
            validate={zodValidator(backtestSchema)}
            onSubmit={(values) => run(values)}
          >
            {({ values, submitForm }) => {
              const ratio = (Number(values.tp) || 0) / (Number(values.sl) || 1);
              return (
                <Form className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm text-muted">Activo</label>
                    <Field as="select" name="symbol" className={inputClass}>
                      {SYMBOLS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm text-muted">Take profit</label>
                      <div className="relative">
                        <Field name="tp" type="number" className={`${inputClass} pr-7`} />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">%</span>
                      </div>
                      <ErrorMessage name="tp" component="div" className="text-xs text-bad" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm text-muted">Stop loss</label>
                      <div className="relative">
                        <Field name="sl" type="number" className={`${inputClass} pr-7`} />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">%</span>
                      </div>
                      <ErrorMessage name="sl" component="div" className="text-xs text-bad" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-elevated/50 px-4 py-3">
                    <span className="text-sm text-muted">Riesgo : beneficio</span>
                    <span className="text-sm font-semibold tabular-nums text-accent">1 : {ratio.toFixed(1)}</span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => submitForm()} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-bright font-medium transition-colors">
                      <Play size={15} /> Correr backtest
                    </button>
                    {current && (
                      <button type="button" onClick={save} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-accent text-accent hover:bg-accent/10 font-medium transition-colors">
                        <Save size={15} /> Guardar
                      </button>
                    )}
                  </div>
                </Form>
              );
            }}
          </Formik>
        </div>

        {/* Resultado */}
        <div className="lg:col-span-3 rounded-xl border border-line bg-surface p-4 sm:p-6">
          <h2 className="font-medium mb-4">Resultado</h2>
          {current ? (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {[
                  { label: "Win rate", value: `${current.winRate}%`, icon: Target, color: tone(current.winRate, 50, 40) },
                  { label: "Profit factor", value: current.profitFactor.toFixed(2), icon: Scale, color: tone(current.profitFactor, 1.5, 1.2) },
                  { label: "Drawdown", value: `-${current.drawdown}%`, icon: TrendingDown, color: tone(30 - current.drawdown, 15, 5) },
                  { label: "Retorno total", value: `${current.totalReturn >= 0 ? "+" : ""}${current.totalReturn}%`, icon: TrendingUp, color: current.totalReturn >= 0 ? "text-good" : "text-bad" },
                  { label: "Operaciones", value: String(current.trades), icon: Activity, color: "text-accent" },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-elevated/40 border border-line p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">{m.label}</span>
                      <m.icon size={15} className={m.color} />
                    </div>
                    <div className={`text-2xl font-semibold tabular-nums mt-2 ${m.color}`}>{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-xs text-muted mb-1.5">
                  <span>Win rate</span>
                  <span className="tabular-nums">{current.winRate}%</span>
                </div>
                <div className="h-2 rounded-full bg-elevated overflow-hidden">
                  <div className="h-full rounded-full bg-primary-bright" style={{ width: `${current.winRate}%` }} />
                </div>
              </div>

              <p className="text-xs text-muted border-t border-line pt-3">
                Resultado simulado. Conectá el motor de backtest real del backend para datos verdaderos.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Play size={28} className="text-muted mb-3" />
              <p className="text-sm text-muted">Configurá y corré el backtest para ver resultados.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 sm:mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold tracking-tight">Backtests guardados</h2>
          <span className="text-xs text-muted">{history.length} en total</span>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Todavía no guardaste ningún backtest.</p>
        ) : (
          <div className="rounded-xl border border-line overflow-x-auto bg-surface">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-surface text-muted text-left border-b border-line">
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Activo</th>
                  <th className="px-4 py-3 font-medium text-right">TP/SL</th>
                  <th className="px-4 py-3 font-medium text-right">Win rate</th>
                  <th className="px-4 py-3 font-medium text-right">Profit factor</th>
                  <th className="px-4 py-3 font-medium text-right">Retorno</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {history.map((b) => (
                  <tr key={b.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 text-muted tabular-nums">{b.createdAt}</td>
                    <td className="px-4 py-3 font-medium">{b.symbol}</td>
                    <td className="px-4 py-3 text-right tabular-nums">+{b.tp}% / -{b.sl}%</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={tone(b.winRate, 50, 40)}>{b.winRate}%</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={tone(b.profitFactor, 1.5, 1.2)}>{b.profitFactor.toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={b.totalReturn >= 0 ? "text-good" : "text-bad"}>
                        {b.totalReturn >= 0 ? "+" : ""}{b.totalReturn}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => remove(b.id)} className="text-muted hover:text-bad transition-colors text-xs">borrar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
