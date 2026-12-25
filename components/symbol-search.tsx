"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { getSymbols } from "@/lib/api";
import type { MarketSymbol } from "@/lib/types";

export default function SymbolSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (symbol: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [symbols, setSymbols] = useState<MarketSymbol[]>([]);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSymbols()
      .then(setSymbols)
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return symbols;
    return symbols.filter(
      (s) => s.symbol.toLowerCase().includes(q) || s.baseAsset.toLowerCase().includes(q),
    );
  }, [symbols, query]);

  const current = symbols.find((s) => s.symbol === value);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 max-w-full rounded-lg bg-surface border border-line px-3 py-2 hover:border-accent transition-colors"
      >
        <span className="font-medium text-sm">{value}</span>
        {current && <span className="text-xs text-muted">{current.baseAsset}</span>}
        <ChevronDown size={14} className="text-muted" />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface shadow-xl">
          <div className="relative p-3 border-b border-line">
            <Search size={15} className="absolute left-6 top-1/2 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar activo…"
              className="w-full rounded-lg bg-ink border border-line pl-8 pr-3 py-1.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-1">
            {filtered.map((s) => (
              <button
                key={s.symbol}
                onClick={() => {
                  onChange(s.symbol);
                  setOpen(false);
                  setQuery("");
                }}
                className={`flex w-full items-center justify-between px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                  s.symbol === value ? "bg-primary/15 text-accent" : "hover:bg-elevated"
                }`}
              >
                <span className="font-medium">{s.symbol}</span>
                <span className="text-xs text-muted">{s.baseAsset}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-sm text-muted text-center py-6">Sin resultados.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
