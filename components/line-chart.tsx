"use client";

import { useEffect, useRef, useState } from "react";

export type Series = { name: string; color: string; values: (number | null)[] };

type Props = {
  title: string;
  series: Series[];
  xLabels: string[];
  yMin: number;
  yMax: number;
  yTicks: number[];
  /** Appended to values in the tooltip and table, e.g. " min". */
  suffix?: string;
  empty: string;
};

const H = 220;
const M = { top: 14, right: 92, bottom: 30, left: 34 };
const SURFACE = "var(--color-panel)";

/**
 * Small multi-series line chart in plain SVG. Categorical colours come from the
 * validated palette (blue, orange, aqua); text stays in text colours, a legend is
 * shown for two or more series, end points carry direct labels, hover or arrow keys
 * move a crosshair with a tooltip, and a table view sits underneath.
 */
export function LineChart({ title, series, xLabels, yMin, yMax, yTicks, suffix = "", empty }: Props) {
  const format = (v: number) => `${v}${suffix}`;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hasData = series.some((s) => s.values.some((v) => v !== null));
  const n = xLabels.length;
  const plotW = width - M.left - M.right;
  const plotH = H - M.top - M.bottom;
  const x = (i: number) => M.left + (n === 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) => M.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  // Path segments break at missing weeks rather than drawing through them.
  const path = (values: (number | null)[]) =>
    values.reduce<string>((d, v, i) => {
      if (v === null) return d;
      const prev = i > 0 ? values[i - 1] : null;
      return `${d}${prev === null ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    }, "");

  // Direct labels at each series' last point, nudged apart so they never overlap.
  const ends = series
    .map((s) => {
      const i = s.values.reduce<number>((last, v, j) => (v !== null ? j : last), -1);
      return i < 0 ? null : { name: s.name, i, yPos: y(s.values[i]!) };
    })
    .filter((e): e is { name: string; i: number; yPos: number } => e !== null)
    .sort((a, b) => a.yPos - b.yPos);
  for (let k = 1; k < ends.length; k++) ends[k].yPos = Math.max(ends[k].yPos, ends[k - 1].yPos + 15);

  const step = n > 1 ? plotW / (n - 1) : plotW;
  const tipLeft = active === null ? 0 : Math.min(Math.max(x(active) - 70, 0), width - 150);

  return (
    // Four rows: in a grid parent they join it as a subgrid, so charts side by side line up.
    <figure className="card row-span-4 grid grid-rows-subgrid gap-y-2">
      <figcaption className="font-semibold">{title}</figcaption>
      {series.length < 2 ? (
        <div aria-hidden="true" />
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mut" aria-label="Legend">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <svg width="18" height="10" aria-hidden="true">
                <line x1="1" y1="5" x2="17" y2="5" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                <circle cx="9" cy="5" r="3.5" fill={s.color} />
              </svg>
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div ref={box} className="relative">
        {!hasData ? (
          <p className="py-10 text-center text-mut">{empty}</p>
        ) : (
          <>
            <svg
              width={width}
              height={H}
              role="img"
              aria-label={title}
              tabIndex={0}
              className="block overflow-visible outline-none focus-visible:outline-2 focus-visible:outline-accent"
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") setActive((a) => Math.min((a ?? -1) + 1, n - 1));
                else if (e.key === "ArrowLeft") setActive((a) => Math.max((a ?? n) - 1, 0));
                else if (e.key === "Escape") setActive(null);
              }}
              onBlur={() => setActive(null)}
              onPointerLeave={() => setActive(null)}
            >
              {yTicks.map((t) => (
                <g key={t}>
                  <line x1={M.left} x2={M.left + plotW} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeWidth="1" />
                  <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="12" fill="var(--color-mut)">
                    {t}
                  </text>
                </g>
              ))}
              {xLabels.map((l, i) => (
                <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--color-mut)">
                  {l}
                </text>
              ))}
              {active !== null && (
                <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + plotH} stroke="var(--color-mut)" strokeWidth="1" />
              )}
              {series.map((s) => (
                <g key={s.name}>
                  <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                  {s.values.map((v, i) =>
                    v === null ? null : (
                      <circle key={i} cx={x(i)} cy={y(v)} r={active === i ? 5.5 : 4} fill={s.color} stroke={SURFACE} strokeWidth="2" />
                    ),
                  )}
                </g>
              ))}
              {ends.map((e) => (
                <text key={e.name} x={x(e.i) + 10} y={e.yPos} dy="0.32em" fontSize="12" fill="var(--color-ink)">
                  {e.name}
                </text>
              ))}
              {xLabels.map((l, i) => (
                <rect
                  key={`hit-${l}`}
                  x={x(i) - step / 2}
                  y={M.top}
                  width={step}
                  height={plotH}
                  fill="transparent"
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                />
              ))}
            </svg>
            {active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute top-0 w-[150px] border border-line bg-bg px-2.5 py-2 text-sm shadow-lg"
                style={{ left: tipLeft }}
              >
                <p className="mb-1 font-semibold">{xLabels[active]}</p>
                {series.map((s) => (
                  <p key={s.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-mut">
                      <i className="inline-block size-2.5 rounded-full" style={{ background: s.color }} />
                      {s.name}
                    </span>
                    <b>{s.values[active] === null ? "–" : format(s.values[active]!)}</b>
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-mut">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-mut">
              <th className="py-1 font-medium">Week</th>
              {series.map((s) => (
                <th key={s.name} className="py-1 font-medium">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {xLabels.map((l, i) => (
              <tr key={l} className="border-t border-line">
                <td className="py-1">{l}</td>
                {series.map((s) => (
                  <td key={s.name} className="py-1">
                    {s.values[i] === null ? "–" : format(s.values[i]!)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
