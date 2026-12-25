"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getScreener, SYMBOL_NAMES, type Score } from "@/lib/api";
import { useLocalStorage } from "@/lib/use-local-storage";
import NewsList from "@/components/news-list";
import { TrendingUp, Wallet, Target, Activity, ArrowUpRight } from "lucide-react";

export default function DashboardPage() {
  const [scores, setScores] = useState<Score[]>([]);
  const [account] = useLocalStorage<{ balance: number }>("meridian:paper", { balance: 10000 });

  useEffect(() => {
    getScreener()
      .then((d) => setScores(d.filter((s) => !s.error)))
      .catch(() => {});
  }, []);

  const buyCount = scores.filter((s) => s.action === "BUY").length;
  const best = scores.length ? Math.max(...scores.map((s) => s.score)) : 0;
  const top = [...scores].sort((a, b) => b.score - a.score).slice(0, 4);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted mt-1">Resumen general de tu mercado y tu cuenta.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6">
        {[
          { label: "Activos monitoreados", value: String(scores.length), icon: Activity, tone: "text-accent" },
          { label: "Señales BUY", value: String(buyCount), icon: TrendingUp, tone: "text-good" },
          { label: "Mejor score", value: String(best), icon: Target, tone: "text-accent" },
          { label: "Paper balance", value: `$${account.balance.toFixed(0)}`, icon: Wallet, tone: "text-accent" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">{s.label}</span>
              <s.icon size={16} className={s.tone} />
            </div>
            <div className={`text-xl sm:text-2xl font-semibold tabular-nums mt-2 ${s.tone}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Top oportunidades */}
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Top oportunidades</h2>
            <Link href="/screener" className="text-xs text-accent hover:underline flex items-center gap-1">
              Ver screener <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {top.length === 0 && <p className="text-sm text-muted">Cargando…</p>}
            {top.map((s) => (
              <Link key={s.symbol} href={`/screener/${s.symbol}`} className="flex items-center justify-between rounded-lg bg-elevated/50 px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-elevated transition-colors">
                <div>
                  <div className="font-medium">{s.symbol}</div>
                  <div className="text-xs text-muted">{SYMBOL_NAMES[s.symbol] ?? s.symbol} · RSI {Math.round(s.rsi)}</div>
                </div>
                <div className="text-right">
                  <div className={`font-semibold tabular-nums ${s.score >= 75 ? "text-good" : "text-muted"}`}>{s.score}</div>
                  <div className="text-xs text-muted">{s.action}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Señales recientes */}
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Señales recientes</h2>
            <Link href="/trading" className="text-xs text-accent hover:underline flex items-center gap-1">
              Ver analítica <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {scores.filter((s) => s.action === "BUY").length === 0 && (
              <p className="text-sm text-muted">Sin señales BUY ahora mismo.</p>
            )}
            {scores
              .filter((s) => s.action === "BUY")
              .sort((a, b) => b.score - a.score)
              .slice(0, 5)
              .map((s) => (
                <Link key={s.symbol} href={`/screener/${s.symbol}`} className="flex items-center justify-between rounded-lg bg-elevated/50 px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-elevated transition-colors">
                  <div>
                    <div className="font-medium">{s.symbol}</div>
                    <div className="text-xs text-muted">{SYMBOL_NAMES[s.symbol] ?? s.symbol}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums text-good">{s.score}</div>
                    <div className="text-xs text-good">BUY</div>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-6 sm:mt-8 rounded-xl border border-line p-4 sm:p-6">
        <NewsList />
      </div>
    </div>
  );
}
