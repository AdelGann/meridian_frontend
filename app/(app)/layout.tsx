import Sidebar from "@/components/sidebar";
import AuthGuard from "@/components/auth-guard";

export const instant = false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="h-screen flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col">
          <header className="flex items-center justify-between px-6 py-4 border-b border-line">
            <span className="text-sm text-muted">
              Binance Spot · 1D / 4H · Top 50
            </span>
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-good" />
              <span className="text-sm text-muted">API conectada</span>
            </div>
          </header>
          <div className="flex-1 p-6 overflow-auto">{children}</div>
        </main>
      </div>
    </AuthGuard>
  );
}
