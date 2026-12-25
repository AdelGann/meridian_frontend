"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Star, Search } from "lucide-react";
import { getSymbols } from "@/lib/api";
import { useLocalStorage } from "@/lib/use-local-storage";
import { DEFAULT_FAVORITES } from "@/lib/favorites";
import type { MarketSymbol } from "@/lib/types";

export default function FavoritesSelector({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [favorites, setFavorites] = useLocalStorage<string[]>("meridian:favorites", DEFAULT_FAVORITES);
  const [symbols, setSymbols] = useState<MarketSymbol[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) {
      getSymbols()
        .then(setSymbols)
        .catch(() => {});
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return symbols;
    return symbols.filter(
      (s) => s.symbol.toLowerCase().includes(q) || s.baseAsset.toLowerCase().includes(q),
    );
  }, [symbols, query]);

  function toggle(symbol: string) {
    setFavorites((f) => (f.includes(symbol) ? f.filter((x) => x !== symbol) : [...f, symbol]));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-surface border border-line p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base sm:text-lg font-semibold">Favoritos</h2>
          <button onClick={onClose} className="text-muted hover:text-fg transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar activo…"
            className="w-full rounded-lg bg-ink border border-line pl-9 pr-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>

        <div className="max-h-64 sm:max-h-96 overflow-y-auto flex flex-col gap-0.5">
          {filtered.map((s) => {
            const fav = favorites.includes(s.symbol);
            return (
              <button
                key={s.symbol}
                onClick={() => toggle(s.symbol)}
                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-elevated transition-colors text-left"
              >
                <div>
                  <span className="font-medium text-sm">{s.symbol}</span>
                  <span className="text-xs text-muted ml-2">{s.baseAsset}</span>
                </div>
                <Star size={16} className={fav ? "text-warn" : "text-muted"} fill={fav ? "currentColor" : "none"} />
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-sm text-muted text-center py-6">No se encontraron activos.</p>
          )}
        </div>

        <div className="mt-4 text-xs text-muted">{favorites.length} favoritos seleccionados</div>
      </div>
    </div>
  );
}
