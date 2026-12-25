"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Table2,
  Wallet,
  NotebookPen,
  FlaskConical,
  Calculator,
  Newspaper,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import Logo from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import { useLocalStorage } from "@/lib/use-local-storage";
import { getMe, type AuthUser } from "@/lib/api";
import { clearAuth, getStoredUser, getToken, setAuth } from "@/lib/auth";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/screener", label: "Screener", icon: Table2 },
  { href: "/paper", label: "Trading", icon: Wallet },
  { href: "/trading", label: "Analítica", icon: NotebookPen },
  { href: "/backtest", label: "Backtesting", icon: FlaskConical },
  { href: "/calculator", label: "Calculadora OCO", icon: Calculator },
  { href: "/news", label: "Noticias", icon: Newspaper },
];

export default function Sidebar({
  mobile = false,
  onClose,
}: {
  mobile?: boolean;
  onClose?: () => void;
} = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsedPref, setCollapsed] = useLocalStorage<boolean>("meridian:sidebar-collapsed", false);
  const collapsed = !mobile && collapsedPref;
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
    const token = getToken();
    if (!token) return;
    let active = true;
    getMe(token)
      .then((u) => {
        if (active) {
          setUser(u);
          setAuth(token, u);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function logout() {
    clearAuth();
    onClose?.();
    router.replace("/login");
  }

  const initial = (user?.name || user?.email || "M").trim().charAt(0).toUpperCase();

  return (
    <aside
      className={
        mobile
          ? "w-72 max-w-[85vw] h-full shrink-0 border-r border-line flex flex-col bg-surface"
          : `hidden lg:flex shrink-0 border-r border-line flex-col bg-surface h-full transition-[width] duration-200 ${
              collapsed ? "w-16" : "w-60"
            }`
      }
    >
      <div
        className={`flex items-center border-b border-line shrink-0 ${
          mobile
            ? "justify-between px-4 py-4"
            : collapsed
              ? "justify-center px-2 py-4"
              : "justify-between px-4 py-5"
        }`}
      >
        {!collapsed && <Logo />}
        {mobile ? (
          <button
            onClick={onClose}
            title="Cerrar menú"
            aria-label="Cerrar menú"
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-line text-muted hover:text-fg hover:border-accent transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expandir menú" : "Colapsar menú"}
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-line text-muted hover:text-fg hover:border-accent transition-colors cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        )}
      </div>

      <nav
        className={`flex flex-col gap-1 p-3 flex-1 overflow-y-auto min-h-0 ${
          collapsed ? "items-center" : ""
        }`}
      >
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              title={collapsed ? label : undefined}
              aria-label={label}
              className={`flex items-center rounded-lg text-sm transition-colors ${
                collapsed ? "justify-center w-10 h-10" : "gap-3 px-3 py-2"
              } ${
                active
                  ? "bg-primary/15 text-accent"
                  : "text-muted hover:text-fg hover:bg-elevated"
              }`}
            >
              <Icon size={16} />
              {!collapsed && label}
            </Link>
          );
        })}
      </nav>

      <div
        className={`p-3 border-t border-line shrink-0 flex flex-col gap-2 ${
          collapsed ? "items-center" : ""
        }`}
      >
        <ThemeToggle />
        {collapsed ? (
          <button
            onClick={logout}
            title="Salir"
            aria-label="Salir"
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-line text-muted hover:text-fg hover:border-accent transition-colors cursor-pointer"
          >
            <LogOut size={16} />
          </button>
        ) : (
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-semibold text-white">
              {initial}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium truncate">{user?.name ?? "Cuenta local"}</span>
                {user?.role === "admin" && (
                  <span className="text-[10px] px-1 rounded bg-primary/20 text-accent shrink-0">
                    admin
                  </span>
                )}
              </div>
              <div className="text-xs text-muted truncate">{user?.email ?? "Sin sesión"}</div>
            </div>
            <button
              onClick={logout}
              title="Salir"
              aria-label="Salir"
              className="ml-auto text-muted hover:text-fg transition-colors cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
