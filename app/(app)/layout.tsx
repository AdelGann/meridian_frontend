import AuthGuard from "@/components/auth-guard";
import AppShell from "@/components/app-shell";

export const instant = false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
