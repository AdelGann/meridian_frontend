import Link from "next/link";
import Logo from "@/components/logo";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-line">
        <Logo />
        <nav className="flex items-center gap-3 sm:gap-6 text-sm text-muted">
          <a href="#features" className="hidden sm:inline hover:text-fg transition-colors">Características</a>
          <a href="#how" className="hidden sm:inline hover:text-fg transition-colors">Cómo funciona</a>
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg border border-line hover:border-accent hover:text-fg transition-colors"
          >
            Iniciar sesión
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <main
        className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 py-14 sm:py-24"
        style={{
          background:
            "linear-gradient(135deg, rgba(37,99,235,0.10) 0%, transparent 45%, transparent 55%, rgba(96,165,250,0.06) 100%)",
        }}
      >
        <div className="max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-accent bg-primary/10 border border-primary/30 rounded-full px-3 py-1 mb-6">
            Evaluación honesta · sin cajas negras
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight">
            Señales de trading{" "}
            <span className="text-primary-bright">transparentes</span> y{" "}
            <span className="text-accent">medibles</span>
          </h1>
          <p className="mt-5 sm:mt-6 text-base sm:text-lg text-muted max-w-xl mx-auto">
            Indicadores técnicos calculados a mano, un scorer determinista y un
            modelo de ML validado con walk-forward. Sin promesas de 100%: solo
            datos y método.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/dashboard"
              className="w-full sm:w-auto text-center px-6 py-3 rounded-lg bg-primary hover:bg-primary-bright font-medium transition-colors"
            >
              Ir al dashboard
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto text-center px-6 py-3 rounded-lg border border-line hover:border-accent font-medium transition-colors"
            >
              Crear cuenta
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 mt-12 sm:mt-20 text-center">
          {[
            { n: "4", l: "Indicadores a mano" },
            { n: "0-100", l: "Score ponderado" },
            { n: "walk-forward", l: "Validación sin leakage" },
          ].map((s) => (
            <div key={s.l} className="flex flex-col items-center">
              <span className="text-3xl font-semibold text-accent">{s.n}</span>
              <span className="text-sm text-muted mt-1">{s.l}</span>
            </div>
          ))}
        </div>
      </main>

      {/* Features */}
      <section id="features" className="border-t border-line px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-4xl mx-auto grid sm:grid-cols-3 gap-5 sm:gap-8">
          {[
            {
              t: "Motor determinista",
              d: "EMA, RSI, ATR y soportes implementados desde cero con NumPy, sin librerías ocultas.",
            },
            {
              t: "Scorer ponderado",
              d: "Tendencia, soporte, RSI y volumen combinados en un Score de 0 a 100.",
            },
            {
              t: "ML validado",
              d: "Random Forest entrenado con walk-forward y control de data leakage.",
            },
          ].map((f) => (
            <div key={f.t} className="p-5 sm:p-6 rounded-xl bg-surface border border-line">
              <div className="w-8 h-1 rounded bg-primary mb-4" />
              <h3 className="font-semibold mb-2">{f.t}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-line px-4 sm:px-6 py-8 text-center text-sm text-muted">
        Meridian — proyecto de investigación por cuenta propia.
      </footer>
    </div>
  );
}
