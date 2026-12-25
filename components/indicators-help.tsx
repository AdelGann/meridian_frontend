"use client";

import { useEffect, useState } from "react";
import { HelpCircle, X } from "lucide-react";

const SECTIONS = [
  {
    title: "Score y acción",
    items: [
      {
        name: "Score (0-100)",
        desc: "Promedio ponderado: 0.25·Tendencia + 0.35·Soporte + 0.25·RSI + 0.15·Volumen. Cada barra se muestra con 1 decimal.",
      },
      {
        name: "Acción sugerida",
        desc: "BUY si el Score ≥ 75; si no, WAIT. En WAIT el screener muestra precios orientativos: compra cerca del soporte · venta cerca de la resistencia.",
      },
      {
        name: "Tiempo estimado (ETA)",
        desc: "Tiempo característico por volatilidad: (ln(objetivo/precio) / σ)² velas × duración del timeframe. Es una estimación (la distribución tiene cola pesada), no una promesa.",
      },
    ],
  },
  {
    title: "Tendencia",
    items: [
      {
        name: "Tendencia (sub-score)",
        desc: "Sigmoide de la distancia precio↔EMA200 + pendiente de la EMA50. 50 = precio en EMA200; >50 alcista; <50 bajista. Nunca se pega en 0.",
      },
      {
        name: "EMA 200",
        desc: "Media móvil exponencial de 200 velas: tendencia estructural. Precio por encima = alcista; por debajo = bajista.",
      },
      {
        name: "Tendencia (Alcista/Bajista)",
        desc: "Estado simple: si el precio está sobre la EMA200 se muestra Alcista; si está debajo, Bajista.",
      },
    ],
  },
  {
    title: "Soporte y resistencia",
    items: [
      {
        name: "Soporte",
        desc: "Nivel donde el precio suele rebotar. Se detecta con mínimos locales (ventana ±5 velas), se agrupan los toques a ≤1.5% y se promedio el grupo. Se elige el más cercano por debajo del precio.",
      },
      {
        name: "Soporte (sub-score)",
        desc: "100·e^(−distancia%/8): ~100 si el precio está pegado al soporte y decae al alejarse. Una resistencia muy cercana lo penaliza.",
      },
      {
        name: "Precio sobre soporte",
        desc: "Cuánto está el precio por encima del soporte (en % del soporte). La 'caída' indica cuánto tendría que bajar para tocarlo (base precio).",
      },
      {
        name: "Resistencia",
        desc: "Techo más cercano por encima (máximos locales + clustering). También incluye soportes rotos que quedaron encima del precio (polaridad). Penaliza el soporte y sirve de objetivo de venta.",
      },
      {
        name: "Toques",
        desc: "Cuántas veces se tocó esa zona. Más toques = zona más fuerte.",
      },
    ],
  },
  {
    title: "RSI",
    items: [
      {
        name: "RSI (real)",
        desc: "Índice de fuerza relativa (0-100). Por encima de 70 = sobrecompra; por debajo de 30 = sobreventa.",
      },
      {
        name: "RSI (sub-score)",
        desc: "Más alto = más oportunidad de compra por sobreventa: 100 si RSI ≤ 30 o divergencia alcista; 0 si RSI ≥ 70. Ojo: un RSI alto da barra baja, no es un error.",
      },
      {
        name: "Divergencia RSI",
        desc: "El precio hace un mínimo más bajo pero el RSI hace un mínimo más alto → señal alcista de agotamiento de la caída.",
      },
    ],
  },
  {
    title: "Volumen y momentum",
    items: [
      {
        name: "Volumen (sub-score)",
        desc: "Z-score del volumen de la última vela cerrada contra la media y desvío de 20 velas: >50 = volumen por encima de lo normal (confirma); <50 = bajo.",
      },
      {
        name: "MACD (hist)",
        desc: "Diferencia entre MACD y su señal. >0 = momentum alcista; <0 = bajista.",
      },
      {
        name: "Bollinger",
        desc: "Banda media ± 2 desvíos estándar. Precio cerca de la inferior = sobreventa/posible rebote; cerca de la superior = sobrecompra.",
      },
    ],
  },
  {
    title: "Predicter y noticias",
    items: [
      {
        name: "Predicter — rango probable",
        desc: "Motor de bootstrap histórico (Monte Carlo, 2000 rutas) con precio en vivo: usa velas base 1m para 1 minuto y velas 1h para 1 hora, 1 día, 1 semana y 1 mes (mismas trayectorias con checkpoints 1/24/168/720), muestreo por ventana de sesión ±1 hora y deriva amortiguada según plazo. Muestra las velas bajas y altas más probables para invertir: mediana (p50) del mínimo/máximo alcanzado (~50% de las rutas llegan al menos a ese nivel) con su % respecto al precio actual y rango p25–p75; el potencial compra→venta y la probabilidad de vela alcista/bajista (cierre arriba/abajo del precio actual). Se actualiza automáticamente según la temporalidad del gráfico (1m cada 5 s, 5m cada 10 s, 1h cada 1 min, 1d cada 5 min…) y ante movimientos fuertes del precio en vivo. No es certeza ni asesoría financiera.",
      },
      {
        name: "Cierre más allá (prob_close)",
        desc: "Probabilidad de que al terminar el plazo el precio cierre más allá del objetivo (más estricta que solo tocarlo).",
      },
      {
        name: "σ por vela",
        desc: "Volatilidad: desvío de los retornos logarítmicos por vela. Más alta = movimientos más grandes y probabilidades más altas.",
      },
      {
        name: "Noticias / sentimiento",
        desc: "Titulares reales de CoinTelegraph, Decrypt y CryptoSlate (RSS). Sentimiento por palabras clave: +1 positivo, 0 neutral, −1 negativo; etiqueta del activo detectado.",
      },
    ],
  },
];

export default function IndicatorsHelp({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-line text-xs text-muted hover:text-fg hover:border-accent transition-colors cursor-pointer ${className}`}
      >
        <HelpCircle size={14} />
        <span className="hidden sm:inline">Cómo leer los indicadores</span>
        <span className="sm:hidden">Ayuda</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-surface p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold tracking-tight">Cómo leer los indicadores</h2>
                <p className="text-xs text-muted mt-1">
                  Cada temporalidad usa sus propias velas: al cambiar el timeframe, todos los indicadores se recalculan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="p-1.5 rounded-lg text-muted hover:text-fg hover:bg-elevated transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {SECTIONS.map((sec) => (
                <section key={sec.title} className="rounded-xl border border-line bg-elevated/30 p-4">
                  <h3 className="text-sm font-medium mb-2 text-accent">{sec.title}</h3>
                  <div className="flex flex-col gap-2.5">
                    {sec.items.map((it) => (
                      <div key={it.name}>
                        <div className="text-sm font-medium">{it.name}</div>
                        <p className="text-xs text-muted leading-relaxed">{it.desc}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
