// SHARED: TUI-style box (like btop): thin border, title sitting in the top border line.
export function Panel({
  title,
  meta,
  children,
  accent = "text-t-cyan",
  className = "",
}: {
  title: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  accent?: string;
  className?: string;
}) {
  return (
    <section className={`relative border border-t-line bg-t-panel px-3 pb-3 pt-4 ${className}`}>
      <h2 className={`absolute -top-[9px] left-3 bg-t-bg px-1 text-[12px] leading-4 ${accent}`}>
        ┤ {title} ├
      </h2>
      {meta && <span className="absolute -top-[9px] right-3 bg-t-bg px-1 text-[11px] leading-4 text-t-dim">{meta}</span>}
      {children}
    </section>
  );
}

// Tiny bar sparkline, values are scaled to the max.
export function Spark({ values, color = "bg-t-green", height = 28 }: { values: number[]; color?: string; height?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-px" style={{ height }}>
      {values.map((v, i) => (
        <div key={i} className={`w-1.5 ${v === 0 ? "bg-t-line" : color}`} style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />
      ))}
    </div>
  );
}

// Block meter like "████████░░░░" with a gradient colour by level.
export function Meter({ value, max = 100, width = 16 }: { value: number; max?: number; width?: number }) {
  const filled = Math.round((Math.min(value, max) / max) * width);
  const pct = value / max;
  const color = pct < 0.25 ? "text-t-red" : pct < 0.5 ? "text-t-amber" : "text-t-green";
  return (
    <span className="whitespace-pre">
      <span className={color}>{"█".repeat(filled)}</span>
      <span className="text-t-line">{"░".repeat(width - filled)}</span>
    </span>
  );
}
