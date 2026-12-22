"use client";
import { CATEGORIES, cToF } from "@/lib/heatindex";

interface Pt {
  t: string;
  outC: number;
  inC: number;
  hiF: number;
  powerOn: boolean;
}

const fmtT = (t: string) => {
  const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10)));
  return d;
};

export function HourChart({ hours, compareIn, compareLabel, unit = "F", compact = false }: { hours: Pt[]; compareIn?: number[]; compareLabel?: string; unit?: "F" | "C"; compact?: boolean }) {
  const W = compact ? 640 : 1000;
  const H = compact ? 300 : 340;
  const M = { l: 50, r: 14, t: 16, b: 40 };
  const conv = (c: number) => (unit === "F" ? cToF(c) : c);
  const ys = [...hours.flatMap((h) => [conv(h.outC), conv(h.inC)]), ...(compareIn ?? []).map(conv), ...hours.filter((h) => !h.powerOn).map((h) => (unit === "F" ? h.hiF : ((h.hiF - 32) * 5) / 9))];
  const lo = Math.floor((Math.min(...ys) - 2) / 5) * 5;
  const hi = Math.ceil((Math.max(...ys) + 2) / 5) * 5;
  const n = hours.length;
  const sx = (i: number) => M.l + (i / Math.max(1, n - 1)) * (W - M.l - M.r);
  const sy = (y: number) => H - M.b - ((y - lo) / (hi - lo)) * (H - M.t - M.b);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join("");
  const outStart = hours.findIndex((h) => !h.powerOn);
  let outEnd = outStart;
  while (outEnd + 1 < n && !hours[outEnd + 1].powerOn) outEnd++;
  const ticks: number[] = [];
  for (let y = lo; y <= hi; y += (hi - lo) > 40 ? 10 : 5) ticks.push(y);
  const dangerY = unit === "F" ? 103 : ((103 - 32) * 5) / 9;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Indoor and outdoor temperature and indoor heat index, hour by hour">
        {outStart >= 0 && <rect x={sx(outStart)} y={M.t} width={sx(outEnd) - sx(outStart)} height={H - M.t - M.b} fill="#1b1f2e" opacity="0.05" />}
        {outStart >= 0 && <text x={sx(outStart) + 6} y={M.t + 14} fontSize="12" fontWeight="600" fill="#1b1f2e">power out</text>}
        {ticks.map((y) => (
          <g key={y}>
            <line x1={M.l} x2={W - M.r} y1={sy(y)} y2={sy(y)} stroke="#ebe8e4" />
            <text x={M.l - 8} y={sy(y) + 4} textAnchor="end" fontSize="12" fill="#4d5a6b" className="tabular">{y}°</text>
          </g>
        ))}
        {hours.map((h, i) => {
          if (!fmtT(h.t) || i % 24 !== 0) return null;
          const d = fmtT(h.t);
          return (
            <g key={h.t}>
              <line x1={sx(i)} x2={sx(i)} y1={M.t} y2={H - M.b} stroke="#ddd8d2" />
              <text x={sx(i) + 4} y={H - M.b + 18} fontSize="12" fill="#4d5a6b">{d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</text>
            </g>
          );
        })}
        {dangerY > lo && dangerY < hi && (
          <g>
            <line x1={M.l} x2={W - M.r} y1={sy(dangerY)} y2={sy(dangerY)} stroke="#ea580c" strokeDasharray="6 4" strokeWidth="1.4" />
            <text x={W - M.r - 4} y={sy(dangerY) - 6} textAnchor="end" fontSize="12" fill="#c2410c" fontWeight="600">heat index Danger (103°F)</text>
          </g>
        )}
        <path d={line(hours.map((h) => conv(h.outC)))} fill="none" stroke="#9ca3af" strokeWidth="1.8" />
        {compareIn && <path d={line(compareIn.map(conv))} fill="none" stroke="#1f6f8b" strokeWidth="2.2" strokeDasharray="6 4" />}
        <path d={line(hours.map((h) => conv(h.inC)))} fill="none" stroke="#c2410c" strokeWidth="2.6" />
        {hours.map((h, i) =>
          h.powerOn ? null : (
            <circle key={i} cx={sx(i)} cy={sy(unit === "F" ? h.hiF : ((h.hiF - 32) * 5) / 9)} r="1.8" fill="#7c2d12" opacity="0.7" />
          ),
        )}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><svg width="18" height="8" aria-hidden="true"><path d="M0 4h18" stroke="#c2410c" strokeWidth="2.6" /></svg>indoor air</span>
        <span className="flex items-center gap-1.5"><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="2.5" fill="#7c2d12" /></svg>indoor heat index (outage)</span>
        <span className="flex items-center gap-1.5"><svg width="18" height="8" aria-hidden="true"><path d="M0 4h18" stroke="#9ca3af" strokeWidth="2" /></svg>outdoor air</span>
        {compareIn && <span className="flex items-center gap-1.5"><svg width="18" height="8" aria-hidden="true"><path d="M0 4h18" stroke="#1f6f8b" strokeWidth="2.2" strokeDasharray="5 3" /></svg>{compareLabel}</span>}
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-4 rounded-sm bg-ink/10" />power out</span>
      </figcaption>
    </figure>
  );
}

export function CategoryBar({ hoursByCategory, total }: { hoursByCategory: Record<string, number>; total: number }) {
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full" aria-hidden="true">
        {CATEGORIES.map((c) => (hoursByCategory[c.key] ? <div key={c.key} style={{ width: `${(hoursByCategory[c.key] / total) * 100}%`, background: c.color }} /> : null))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {CATEGORIES.map((c) => (
          <li key={c.key} className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: c.color }} />
            {c.label}: <span className="font-semibold text-ink tabular">{hoursByCategory[c.key] ?? 0} h</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
