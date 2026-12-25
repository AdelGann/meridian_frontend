"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getNews, type NewsArticle } from "@/lib/api";
import { timeAgo } from "@/lib/time";

const columns = [
  { key: "positivo", label: "Tendencia positiva", color: "text-good", border: "border-good/30" },
  { key: "neutral", label: "Neutral", color: "text-muted", border: "border-line" },
  { key: "negativo", label: "Tendencia negativa", color: "text-bad", border: "border-bad/30" },
] as const;

export default function NewsBoard({ symbol }: { symbol?: string }) {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getNews(symbol)
      .then((d) => {
        if (active) setNews(d);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Error al cargar noticias");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [symbol]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold tracking-tight">Noticias por tendencia</h2>
        {loading && <Loader2 size={14} className="animate-spin text-muted" />}
      </div>

      {error && <p className="text-sm text-bad mb-4">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map((col) => {
          const items = news.filter((n) => n.sentiment === col.key);
          return (
            <div key={col.key} className={`rounded-xl border ${col.border} bg-surface p-4`}>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-sm font-medium ${col.color}`}>{col.label}</span>
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {!loading && items.length === 0 && (
                  <p className="text-xs text-muted">Sin noticias por ahora.</p>
                )}
                {items.map((n, i) => (
                  <a key={i} href={n.url} target="_blank" rel="noreferrer" className="text-sm leading-snug block group">
                    <p className="text-fg group-hover:text-accent transition-colors">{n.title}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {n.source} · {timeAgo(n.published_at)} · {n.tag}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
