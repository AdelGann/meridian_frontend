"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  ReferenceLine,
} from "recharts";
import { Target, TrendingUp, Scale, TrendingDown, ArrowUpRight, ArrowDownRight, Trophy, Flame, type LucideIcon } from "lucide-react";
import type { Signal, Trade } from "@/lib/types";

// El diario de operaciones/señales se conectará al backend (modelo Trade pendiente).
const trades: Trade[] = [];
const signals: Signal[] = [];

type Event = {
  id: string;
  date: string;
  label: string;
  type: "operación" | "señal";
  result: number;
  won: boolean;
};

const events: Event[] = [
  ...trades.map((t, i) => ({
    id: `op-${i}`, date: t.closedAt, label: t.symbol, type: "operación" as const, result: t.result, won: t.result > 0,
  })),
  ...signals.filter((s) => s.hit !== null).map((s, i) => ({
    id: `sig-${i}`, date: s.createdAt.slice(0, 10), label: s.symbol, type: "señal" as const, result: s.hit ? 10 : -3, won: s.hit as boolean,
  })),
].sort((a, b) => a.date.localeCompare(b.date));

const wins = events.filter((e) => e.won);
const losses = events.filter((e) => !e.won);
const winRate = events.length ? Math.round((wins.length / events.length) * 100) : 0;
const totalPnl = events.reduce((a, e) => a + e.result, 0);
const grossWin = wins.reduce((a, e) => a + e.result, 0);
const grossLoss = Math.abs(losses.reduce((a, e) => a + e.result, 0));
const profitFactor = grossLoss > 0 ? grossWin / grossLoss : 0;
const avgWin = wins.length ? grossWin / wins.length : 0;
const avgLoss = losses.length ? grossLoss / losses.length : 0;
const best = events.length ? Math.max(...events.map((e) => e.result)) : 0;
const worst = events.length ? Math.min(...events.map((e) => e.result)) : 0;

let cum = 0;
let peak = 0;
let maxDD = 0;
const cumulative = events.map((e, i) => {
  cum += e.result;
  peak = Math.max(peak, cum);
  maxDD = Math.max(maxDD, peak - cum);
  return { index: i, value: Math.round(cum * 10) / 10 };
});

const byMonth: Record<string, number> = {};
for (const e of events) {
  const m = e.date.slice(0, 7);
  byMonth[m] = (byMonth[m] ?? 0) + e.result;
}
const monthly = Object.entries(byMonth)
  .map(([month, pnl]) => ({ month: month.slice(5) + "/" + month.slice(2, 4), pnl: Math.round(pnl * 10) / 10 }))
  .sort((a, b) => a.month.localeCompare(b.month));

const donutData = [
  { name: "Ganados", value: wins.length },
  { name: "Perdidos", value: losses.length },
];

function Kpi({ label, value, sub, icon: Icon, tone }: { label: string; value: string; sub?: string; icon: LucideIcon; tone?: "good" | "bad" | "accent" }) {
  const color = tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : "text-accent";
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{label}</span>
        <Icon size={16} className={color} />
      </div>
      <div className={`text-2xl sm:text-3xl font-semibold tabular-nums mt-2 ${color}`}>{value}</div>
      {sub && <div className="text-xs text-muted mt-1">{sub}</div>}
    </div>
  );
}

export default function AnalyticsPage() {
  const [filterType, setFilterType] = useState("all");
  const [filterResult, setFilterResult] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = events.filter(
    (e) =>
      (filterType === "all" || e.type === filterType) &&
      (filterResult === "all" || (filterResult === "won" ? e.won : !e.won)),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Analítica</h1>
        <p className="text-sm text-muted mt-1">Rendimiento de tu trading, de un vistazo.</p>
        {events.length === 0 && (
          <p className="text-sm text-muted mt-1">Aún no hay operaciones registradas.</p>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-5 sm:mb-6">
        <Kpi label="Win rate" value={`${winRate}%`} sub={`${wins.length} de ${events.length}`} icon={Target} tone="accent" />
        <Kpi label="P&L total" value={`${totalPnl >= 0 ? "+" : ""}${totalPnl.toFixed(1)}%`} icon={totalPnl >= 0 ? TrendingUp : TrendingDown} tone={totalPnl >= 0 ? "good" : "bad"} />
        <Kpi label="Profit factor" value={profitFactor.toFixed(2)} icon={Scale} tone="accent" />
        <Kpi label="Max drawdown" value={`-${maxDD.toFixed(1)}%`} icon={TrendingDown} tone="bad" />
        <Kpi label="Ganancia media" value={`+${avgWin.toFixed(1)}%`} icon={ArrowUpRight} tone="good" />
        <Kpi label="Pérdida media" value={`${avgLoss.toFixed(1)}%`} icon={ArrowDownRight} tone="bad" />
      </div>

      {/* Equity curve + donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
        <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Curva de equity</h2>
            <span className={`text-sm font-semibold tabular-nums ${totalPnl >= 0 ? "text-good" : "text-bad"}`}>
              {totalPnl >= 0 ? "+" : ""}{totalPnl.toFixed(1)}%
            </span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={cumulative} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="index" hide />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ stroke: "var(--line)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }} labelFormatter={() => ""} formatter={(v) => [`${v ?? 0}%`, "Acumulado"]} />
              <ReferenceLine y={0} stroke="var(--muted)" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2.5} fill="url(#eq)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 sm:p-6 flex flex-col">
          <h2 className="font-medium mb-4">Win / Loss</h2>
          <div className="relative flex-1">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={85} paddingAngle={4} strokeWidth={0}>
                  <Cell fill="#22c55e" />
                  <Cell fill="#ef4444" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-semibold tabular-nums">{winRate}%</span>
              <span className="text-xs text-muted">win rate</span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-5 text-xs mt-2">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-good" /> {wins.length} ganados</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-bad" /> {losses.length} perdidos</span>
          </div>
        </div>
      </div>

      {/* Mensual + extremos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
        <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-4 sm:p-6">
          <h2 className="font-medium mb-4">Resultado por mes</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthly} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--elevated)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                {monthly.map((m, i) => (
                  <Cell key={i} fill={m.pnl >= 0 ? "#22c55e" : "#ef4444"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 sm:p-6 flex flex-col justify-between">
          <h2 className="font-medium mb-4">Extremos</h2>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between rounded-lg bg-elevated/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-muted"><Trophy size={15} className="text-good" /> Mejor</span>
              <span className="text-sm font-semibold tabular-nums text-good">+{best}%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-elevated/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-muted"><Flame size={15} className="text-bad" /> Peor</span>
              <span className="text-sm font-semibold tabular-nums text-bad">{worst}%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-elevated/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-muted"><Scale size={15} className="text-accent" /> Ratio gan/per</span>
              <span className="text-sm font-semibold tabular-nums">{(avgWin / Math.max(0.1, avgLoss)).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="rounded-xl border border-line overflow-x-auto bg-surface">
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
          <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }} className="rounded-lg bg-ink border border-line px-3 py-1.5 text-sm outline-none focus:border-accent">
            <option value="all">Todos los tipos</option>
            <option value="operación">Operaciones</option>
            <option value="señal">Señales</option>
          </select>
          <select value={filterResult} onChange={(e) => { setFilterResult(e.target.value); setPage(1); }} className="rounded-lg bg-ink border border-line px-3 py-1.5 text-sm outline-none focus:border-accent">
            <option value="all">Todos los resultados</option>
            <option value="won">Ganados</option>
            <option value="lost">Perdidos</option>
          </select>
          <span className="text-xs text-muted ml-auto">{filtered.length} resultados</span>
        </div>
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="bg-surface text-muted text-left border-b border-line">
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Activo</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium text-right">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((e) => (
              <tr key={e.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 text-muted tabular-nums">{e.date}</td>
                <td className="px-4 py-3 font-medium">{e.label}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${e.type === "operación" ? "bg-primary/15 text-accent" : "bg-elevated text-muted"}`}>{e.type}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <span className={e.won ? "text-good" : "text-bad"}>{e.won ? "+" : ""}{e.result}%</span>
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-sm text-muted">Sin resultados para este filtro.</td></tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between p-4 border-t border-line">
          <span className="text-xs text-muted">Página {page} de {totalPages}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 rounded-lg border border-line text-sm text-muted hover:text-fg disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Anterior</button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg border border-line text-sm text-muted hover:text-fg disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Siguiente</button>
          </div>
        </div>
      </div>
    </div>
  );
}
