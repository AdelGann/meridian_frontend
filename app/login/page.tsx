"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Formik, Form, Field, ErrorMessage } from "formik";
import Logo from "@/components/logo";
import { loginSchema, registerSchema, zodValidator } from "@/lib/validation";
import { getAuthConfig, loginUser, registerUser, devLogin, GOOGLE_AUTH_URL } from "@/lib/api";
import { setAuth } from "@/lib/auth";

const inputClass =
  "rounded-lg bg-ink border border-line px-3 py-2 text-sm outline-none focus:border-accent transition-colors placeholder:text-muted/50";

type FormValues = { name?: string; email: string; password: string };

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [devEnabled, setDevEnabled] = useState(false);
  const [devEmail, setDevEmail] = useState("admin@meridian.dev");
  const isDev = process.env.NODE_ENV === "development";

  const schema = mode === "login" ? loginSchema : registerSchema;
  const initialValues: FormValues =
    mode === "login"
      ? {
          email: isDev ? devEmail : "",
          password: isDev ? "admin123" : "",
        }
      : { name: "", email: "", password: "" };

  useEffect(() => {
    getAuthConfig().then((c) => {
      setGoogleEnabled(c.google_enabled);
      setDevEnabled(Boolean(c.dev_login_enabled));
      if (c.dev_admin_email) setDevEmail(c.dev_admin_email);
    });
    const err = new URLSearchParams(window.location.search).get("error");
    if (err) {
      setError(
        err === "access_denied"
          ? "Cancelaste el inicio de sesión con Google."
          : `Error de Google: ${err}`,
      );
    }
  }, []);

  async function handleDevLogin() {
    setError(null);
    try {
      const res = await devLogin();
      setAuth(res.access_token, res.user);
      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de login dev");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-8">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6 sm:mb-8">
          <Logo size={30} />
        </div>

        <div className="rounded-2xl bg-surface border border-line p-5 sm:p-8">
          <div className="flex rounded-lg bg-elevated p-1 mb-6">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  mode === m ? "bg-primary text-white" : "text-muted hover:text-fg"
                }`}
              >
                {m === "login" ? "Iniciar sesión" : "Registrarse"}
              </button>
            ))}
          </div>

          <h1 className="text-xl font-semibold mb-1">
            {mode === "login" ? "Bienvenido de vuelta" : "Crear cuenta"}
          </h1>
          <p className="text-sm text-muted mb-6">
            {mode === "login" ? "Accedé a tu panel de señales." : "Empezá a usar Meridian en minutos."}
          </p>

          <Formik
            key={mode}
            initialValues={initialValues}
            enableReinitialize
            validate={zodValidator(schema)}
            onSubmit={async (values, { setSubmitting }) => {
              setError(null);
              try {
                const res =
                  mode === "login"
                    ? await loginUser({ email: values.email, password: values.password })
                    : await registerUser({
                        name: values.name ?? "",
                        email: values.email,
                        password: values.password,
                      });
                setAuth(res.access_token, res.user);
                router.push("/dashboard");
              } catch (e) {
                setError(e instanceof Error ? e.message : "Error de autenticación");
                setSubmitting(false);
              }
            }}
          >
            {({ isSubmitting }) => (
              <Form className="flex flex-col gap-4">
                {mode === "register" && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm text-muted">Nombre</label>
                    <Field name="name" type="text" placeholder="Tu nombre" className={inputClass} />
                    <ErrorMessage name="name" component="div" className="text-xs text-bad" />
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm text-muted">Correo</label>
                  <Field name="email" type="email" placeholder="tu@correo.com" className={inputClass} />
                  <ErrorMessage name="email" component="div" className="text-xs text-bad" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm text-muted">Contraseña</label>
                  <Field name="password" type="password" placeholder="••••••••" className={inputClass} />
                  <ErrorMessage name="password" component="div" className="text-xs text-bad" />
                </div>

                {error && <p className="text-sm text-bad">{error}</p>}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-bright font-medium transition-colors disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Procesando…"
                    : mode === "login"
                      ? "Entrar"
                      : "Registrarme"}
                </button>
              </Form>
            )}
          </Formik>

          <div className="flex items-center gap-3 my-5">
            <div className="h-px flex-1 bg-line" />
            <span className="text-xs text-muted">o</span>
            <div className="h-px flex-1 bg-line" />
          </div>

          {googleEnabled ? (
            <a
              href={GOOGLE_AUTH_URL}
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-line hover:border-accent text-sm font-medium transition-colors"
            >
              <span className="font-semibold text-accent">G</span> Continuar con Google
            </a>
          ) : (
            <button
              type="button"
              disabled
              title="Configura GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en el backend para habilitarlo"
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-line text-sm font-medium opacity-50 cursor-not-allowed"
            >
              <span className="font-semibold text-muted">G</span> Continuar con Google
            </button>
          )}

          {isDev && devEnabled && (
            <>
              <button
                type="button"
                onClick={handleDevLogin}
                className="mt-3 flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-accent/40 bg-primary/10 hover:bg-primary/20 text-sm font-medium text-accent transition-colors cursor-pointer"
              >
                Dev · Entrar como admin ({devEmail})
              </button>
              <p className="mt-2 text-center text-[11px] text-muted">
                Credenciales mock de desarrollo: {devEmail} / admin123
              </p>
            </>
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Herramienta educativa, no es asesoría financiera.{" "}
            <Link href="/" className="text-accent hover:underline">
              Volver al inicio
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
