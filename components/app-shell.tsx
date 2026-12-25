"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import Sidebar from "@/components/sidebar";
import Logo from "@/components/logo";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="h-dvh flex overflow-hidden">
      <Sidebar />

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex shadow-2xl">
            <Sidebar mobile onClose={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-line shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg border border-line text-muted hover:text-fg hover:border-accent transition-colors cursor-pointer shrink-0"
            >
              <Menu size={18} />
            </button>
            <span className="lg:hidden shrink-0">
              <Logo size={22} />
            </span>
            <span className="hidden sm:inline text-sm text-muted truncate">
              Binance Spot · 1D / 4H · Top 50
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="w-2 h-2 rounded-full bg-good" />
            <span className="text-xs sm:text-sm text-muted whitespace-nowrap">
              API conectada
            </span>
          </div>
        </header>
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto overflow-x-hidden">{children}</div>
      </main>
    </div>
  );
}
