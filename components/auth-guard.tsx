"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMe } from "@/lib/api";
import { clearAuth, getToken, setAuth } from "@/lib/auth";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setOk(true);
    let active = true;
    getMe(token)
      .then((user) => {
        if (active) setAuth(token, user);
      })
      .catch(() => {
        if (!active) return;
        clearAuth();
        setOk(false);
        router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (!ok) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted">
        Verificando sesión…
      </div>
    );
  }
  return <>{children}</>;
}
