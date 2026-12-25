export default function ChartLegend() {
  const items = [
    {
      swatch: <span className="inline-block w-3 h-3 rounded-sm bg-good" />,
      label: "Vela verde",
      desc: "el precio subió (cierre > apertura)",
    },
    {
      swatch: <span className="inline-block w-3 h-3 rounded-sm bg-bad" />,
      label: "Vela roja",
      desc: "el precio bajó (cierre < apertura)",
    },
    {
      swatch: <span className="inline-block w-3 h-0.5 rounded bg-accent" />,
      label: "Línea azul",
      desc: "tendencia de corto plazo (EMA 50)",
    },
    {
      swatch: <span className="inline-block w-3 h-0.5 rounded bg-warn" />,
      label: "Línea ámbar",
      desc: "tendencia de largo plazo (EMA 200)",
    },
    {
      swatch: <span className="inline-block w-3 h-0.5 rounded bg-good [background-image:repeating-linear-gradient(90deg,#22c55e_0_4px,transparent_4px_6px)]" />,
      label: "Línea verde punteada",
      desc: "soporte: nivel donde el precio suele rebotar",
    },
    {
      swatch: <span className="inline-block w-1.5 h-3 rounded-sm bg-good/50" />,
      label: "Barras de abajo",
      desc: "volumen: cuánto se negoció en cada vela",
    },
  ];

  return (
    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-2">
          <span className="flex items-center justify-center w-4 shrink-0">{it.swatch}</span>
          <span className="text-xs">
            <span className="font-medium text-fg">{it.label}</span>{" "}
            <span className="text-muted">— {it.desc}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
