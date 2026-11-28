"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "./ui";

export type Point = { label: string; value: number; detail?: string };
export type Format = "number" | "usd" | "micros";

const FORMATS: Record<Format, (n: number) => string> = {
  number: (n) => n.toLocaleString("en"),
  usd: (n) => (n === 0 ? "$0" : n < 0.01 ? "<$0.01" : `$${n.toFixed(2)}`),
  micros: (n) => {
    const usd = n / 1_000_000;
    return usd === 0 ? "$0.00" : usd < 0.01 ? "<$0.01" : `$${usd.toFixed(2)}`;
  },
};

function niceMax(v: number) {
  if (v <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10;
  return step * pow;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * Single-series column chart. One hue (the validated chart green), thin columns with
 * 4px rounded data ends, hairline grid, per-column hover, and a table view.
 */
export function Columns({
  data,
  height = 240,
  format: formatName = "number",
  title,
  highlightLast = true,
}: {
  data: Point[];
  height?: number;
  format?: Format;
  title: string;
  highlightLast?: boolean;
}) {
  const format = FORMATS[formatName];
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  const pad = { top: 12, right: 0, bottom: 28, left: 44 };
  const integers = data.every((d) => Number.isInteger(d.value));
  const max = integers ? Math.max(4, Math.ceil(niceMax(Math.max(...data.map((d) => d.value), 0)) / 4) * 4) : niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const band = data.length ? innerW / data.length : 0;
  const barW = Math.min(24, Math.max(4, band * 0.56));
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 56)));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <button onClick={() => setTable((t) => !t)} className="h-7 rounded-md px-2 text-[12px] text-muted transition-colors hover:bg-raised hover:text-text" aria-pressed={table}>
          {table ? "Chart" : "Table"}
        </button>
      </div>
      {table ? (
        <div className="max-h-[260px] overflow-y-auto rounded-lg border border-line scrollbar-quiet">
          <table className="w-full text-[13px]">
            <caption className="sr-only">{title}</caption>
            <tbody>
              {data.map((d) => (
                <tr key={d.label} className="border-b border-line last:border-0">
                  <td className="px-3 py-2 text-text-2">{d.label}</td>
                  <td className="px-3 py-2 text-right font-mono tabular">{format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative w-full" style={{ height }}>
          {width > 0 ? (
            <svg width={width} height={height} role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
                  <text x={pad.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-[color:var(--muted)] font-mono text-[11px] tabular">
                    {format(t)}
                  </text>
                </g>
              ))}
              {data.map((d, i) => {
                const cx0 = pad.left + band * i + band / 2;
                const h = Math.max(0, y(0) - y(d.value));
                const r = Math.min(4, h / 2, barW / 2);
                const x = cx0 - barW / 2;
                const top = y(d.value);
                const emphasised = hover === i || (hover === null && highlightLast && i === data.length - 1);
                const path =
                  h > 0
                    ? `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${y(0)} Z`
                    : "";
                return (
                  <g key={d.label}>
                    {path ? <path d={path} fill="var(--chart)" opacity={emphasised ? 1 : hover === null ? 0.55 : 0.35} style={{ transition: "opacity 150ms" }} /> : null}
                    <rect x={cx0 - band / 2} y={pad.top} width={band} height={innerH} fill="transparent" onMouseEnter={() => setHover(i)} />
                    {(data.length - 1 - i) % labelEvery === 0 ? (
                      <text x={cx0} y={height - 8} textAnchor="middle" className="fill-[color:var(--muted)] font-mono text-[11px]">
                        {d.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          ) : null}
          {hover !== null && width > 0 ? (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-line bg-card px-3 py-2 shadow-md"
              style={{ left: Math.min(Math.max(pad.left + band * hover + band / 2, 70), width - 70), top: Math.max(0, y(data[hover].value) - 64) }}
            >
              <p className="text-[12px] text-muted">{data[hover].label}</p>
              <p className="font-mono text-[13px] font-medium tabular">{format(data[hover].value)}</p>
              {data[hover].detail ? <p className="text-[12px] text-muted">{data[hover].detail}</p> : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Ranked list with thin bars, for the secondary block next to a main chart. */
export function RankedBars({ rows, format: formatName = "number" }: { rows: { label: string; value: number; sub?: string }[]; format?: Format }) {
  const format = FORMATS[formatName];
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-[14px]">{r.label}</span>
            <span className="font-mono text-[12px] text-text-2 tabular">{format(r.value)}</span>
          </div>
          <div className="h-1 w-full rounded-full bg-raised">
            <div className={cx("h-1 rounded-full bg-chart")} style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          {r.sub ? <span className="text-[12px] text-muted">{r.sub}</span> : null}
        </li>
      ))}
    </ul>
  );
}
