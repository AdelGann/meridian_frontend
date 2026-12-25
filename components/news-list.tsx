"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getNews, type NewsArticle } from "@/lib/api";
import { timeAgo } from "@/lib/time";

const sentimentStyle: Record<string, string> = {
  positivo: "bg-good/15 text-good",
  negativo: "bg-bad/15 text-bad",
  neutral: "bg-elevated text-muted",
};

export default function NewsList({ symbol }: { symbol?: string }) {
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

  const positive = news.filter((n) => n.sentiment === "positivo").length;
  const negative = news.filter((n) => n.sentiment === "negativo").length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold tracking-tight">Noticias</h2>
        <div className="flex items-center gap-3 text-xs text-muted">
          {loading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <>
              <span className="text-good">↑ {positive}</span>
              <span className="text-bad">↓ {negative}</span>
            </>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-bad">{error}</p>}

      <div className="flex flex-col gap-3">
        {!loading && !error && news.length === 0 && (
          <p className="text-sm text-muted">Sin noticias por ahora.</p>
        )}
        {news.map((n, i) => (
          <a
            key={i}
            href={n.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-line bg-surface p-4 hover:bg-elevated/40 transition-colors block"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-medium leading-snug text-sm">{n.title}</h3>
                <div className="flex items-center gap-2 mt-2 text-xs text-muted">
                  <span>{n.source}</span>
                  <span>·</span>
                  <span>{timeAgo(n.published_at)}</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${sentimentStyle[n.sentiment]}`}>
                  {n.sentiment}
                </span>
                <span className="text-xs text-accent">{n.tag}</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
