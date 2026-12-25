"use client";

import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import { Save, TrendingUp, ShieldAlert, Wallet, Copy, Check, Target } from "lucide-react";
import { useLocalStorage } from "@/lib/use-local-storage";
import { calculatorSchema, zodValidator } from "@/lib/validation";
import { computeOco } from "@/lib/logic/calculator";
import type { OcoCalc } from "@/lib/types";

const inputClass =
  "rounded-lg bg-ink border border-line px-3 py-2.5 text-sm outline-none focus:border-accent transition-colors";

export default function CalculatorPage() {
  const [history, setHistory] = useLocalStorage<OcoCalc[]>("meridian:calcs", []);
  const [copied, setCopied] = useState(false);

  function save(values: { capital: number; entry: number; support2: number; stop: number }) {
    const plan = computeOco(values.capital, values.entry, values.support2, values.stop);
    setHistory((h) => [
      {
        id: crypto.randomUUID(),
        ...values,
        tp10: plan.tp10,
        tp15: plan.tp15,
        createdAt: new Date().toLocaleString("es"),
      },
      ...h,
    ]);
  }

  function remove(id: string) {
    setHistory((h) => h.filter((c) => c.id !== id));
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Calculadora OCO</h1>
        <p className="text-sm text-muted mt-1">Regla 50/50: mitad en soporte, mitad para promediar.</p>
      </div>

      <Formik
        initialValues={{ capital: 500, entry: 52, support2: 50.5, stop: 49.4 }}
        validate={zodValidator(calculatorSchema)}
        onSubmit={(values) => save(values)}
      >
        {({ values }) => {
          const capital = Number(values.capital) || 0;
          const entry = Number(values.entry) || 0;
          const support2 = Number(values.support2) || 0;
          const stop = Number(values.stop) || 0;
          const plan = computeOco(capital, entry, support2, stop);

          const risk = entry > 0 ? ((entry - stop) / entry) * capital : 0;
          const gain10 = capital * 0.1;
          const breakEven = (entry + support2) / 2;

          function copyPlan() {
            const text =
              `Plan OCO\n` +
              `Entrada 1 (50%): $${plan.half.toFixed(2)} @ ${entry} → Stop ${stop} · TP ${plan.tp10.toFixed(2)}\n` +
              `Entrada 2 (50%): $${plan.half.toFixed(2)} @ ${support2} → Stop ${stop} · TP ${plan.tp15.toFixed(2)}\n` +
              `Break-even: ${breakEven.toFixed(4)}`;
            navigator.clipboard?.writeText(text).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }

          const levels = [
            { label: "Stop", value: stop, dot: "bg-bad", text: "text-bad" },
            { label: "Soporte 2", value: support2, dot: "bg-primary-bright", text: "text-accent" },
            { label: "Entrada", value: entry, dot: "bg-fg", text: "text-fg" },
            { label: "TP +10%", value: plan.tp10, dot: "bg-good", text: "text-good" },
            { label: "TP +15%", value: plan.tp15, dot: "bg-good", text: "text-good" },
          ];
          const lo = Math.min(...levels.map((l) => l.value));
          const hi = Math.max(...levels.map((l) => l.value));
          const range = hi - lo || 1;
          const pos = (v: number) => Math.max(4, Math.min(96, ((v - lo) / range) * 100));

          return (
            <Form>
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6">
                {[
                  { label: "Capital", value: `$${capital.toFixed(0)}`, icon: Wallet, color: "text-accent" },
                  { label: "Ganancia (+10%)", value: `+$${gain10.toFixed(0)}`, icon: TrendingUp, color: "text-good" },
                  { label: "Riesgo", value: `-$${risk.toFixed(0)}`, icon: ShieldAlert, color: "text-bad" },
                  { label: "Break-even", value: `$${breakEven.toFixed(2)}`, icon: Target, color: "text-fg" },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">{s.label}</span>
                      <s.icon size={16} className={s.color} />
                    </div>
                    <div className={`text-xl sm:text-2xl font-semibold tabular-nums mt-2 ${s.color}`}>{s.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
                {/* Datos */}
                <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-4 sm:p-6">
                  <h2 className="font-medium mb-5">Datos</h2>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm text-muted">Capital (USD)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                        <Field name="capital" type="number" className={`${inputClass} pl-7`} />
                      </div>
                      <ErrorMessage name="capital" component="div" className="text-xs text-bad" />
                    </div>
                    {[
                      { name: "entry", label: "Entrada (soporte 1)" },
                      { name: "support2", label: "Soporte 2 (promedio)" },
                      { name: "stop", label: "Stop-loss" },
                    ].map((f) => (
                      <div key={f.name} className="flex flex-col gap-1.5">
                        <label className="text-sm text-muted">{f.label}</label>
                        <Field name={f.name} type="number" className={inputClass} />
                        <ErrorMessage name={f.name} component="div" className="text-xs text-bad" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual */}
                <div className="lg:col-span-3 rounded-xl border border-line bg-surface p-4 sm:p-6 flex flex-col">
                  <h2 className="font-medium mb-2">Plan de órdenes</h2>

                  {/* Escala de precios horizontal */}
                  <div className="flex-1 flex flex-col justify-center py-6">
                    <div className="relative h-1.5 rounded-full bg-gradient-to-r from-bad via-warn to-good mt-14 mb-2">
                      {levels.map((l) => (
                        <div key={l.label} className="absolute" style={{ left: `${pos(l.value)}%` }}>
                          <span className={`absolute -top-[5px] -translate-x-1/2 w-3 h-3 rounded-full border-2 border-surface ${l.dot}`} />
                        </div>
                      ))}
                    </div>
                    <div className="relative h-16">
                      {levels.map((l) => (
                        <div key={l.label} className="absolute flex flex-col items-center" style={{ left: `${pos(l.value)}%`, transform: "translateX(-50%)" }}>
                          <span className="text-xs font-medium tabular-nums">{l.value.toFixed(2)}</span>
                          <span className={`text-[11px] ${l.text}`}>{l.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Detalle de entradas */}
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="rounded-lg bg-elevated/40 p-3">
                      <div className="text-xs text-muted mb-1">Entrada 1 (50%)</div>
                      <div className="font-medium tabular-nums">${plan.half.toFixed(0)} @ {entry}</div>
                      <div className="text-xs text-muted mt-1 tabular-nums">
                        {entry > 0 ? (plan.half / entry).toFixed(4) : "0"} u · TP {plan.tp10.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-elevated/40 p-3">
                      <div className="text-xs text-muted mb-1">Entrada 2 (50%)</div>
                      <div className="font-medium tabular-nums">${plan.half.toFixed(0)} @ {support2}</div>
                      <div className="text-xs text-muted mt-1 tabular-nums">
                        {support2 > 0 ? (plan.half / support2).toFixed(4) : "0"} u · TP {plan.tp15.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button type="submit" className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-bright font-medium transition-colors">
                      <Save size={15} /> Guardar cálculo
                    </button>
                    <button type="button" onClick={copyPlan} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-line text-muted hover:text-fg hover:border-accent font-medium transition-colors">
                      {copied ? <Check size={15} className="text-good" /> : <Copy size={15} />}
                      {copied ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>

      <div className="mt-6 sm:mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold tracking-tight">Cálculos guardados</h2>
          <span className="text-xs text-muted">{history.length} en total</span>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Todavía no guardaste ningún cálculo.</p>
        ) : (
          <div className="rounded-xl border border-line overflow-x-auto bg-surface">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="bg-surface text-muted text-left border-b border-line">
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium text-right">Capital</th>
                  <th className="px-4 py-3 font-medium text-right">Entrada</th>
                  <th className="px-4 py-3 font-medium text-right">Stop</th>
                  <th className="px-4 py-3 font-medium text-right">TP +10%</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {history.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 text-muted tabular-nums">{c.createdAt}</td>
                    <td className="px-4 py-3 text-right tabular-nums">${c.capital}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.entry}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-bad">{c.stop}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-good">{c.tp10.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => remove(c.id)} className="text-muted hover:text-bad transition-colors text-xs">borrar</button>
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
