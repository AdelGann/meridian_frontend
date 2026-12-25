"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMe } from "@/lib/api";
import { clearAuth, setAuth } from "@/lib/auth";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setError("Falta el token de acceso.");
      return;
    }
    getMe(token)
      .then((user) => {
        setAuth(token, user);
        router.replace("/dashboard");
      })
      .catch((e) => {
        clearAuth();
        setError(e instanceof Error ? e.message : "Error de autenticación");
      });
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-sm text-muted">
      {error ? (
        <>
          <span className="text-bad">{error}</span>
          <a href="/login" className="text-accent hover:underline">
            Volver a iniciar sesión
          </a>
        </>
      ) : (
        <span>Iniciando sesión con Google…</span>
      )}
    </div>
  );
}
