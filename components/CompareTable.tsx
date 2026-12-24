"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { cToF } from "@/lib/heatindex";
import Link from "next/link";

interface Row {
  event: { key: string; city: string; label: string; peakC: number };
  homes: { key: string; name: string; base: number | null; upgraded: number | null; peakC: number; peakUpC: number }[];
}

function cell(h: number | null) {
  if (h === null) return { text: "72+ h", cls: "bg-sage-soft text-sage" };
  if (h < 24) return { text: `${h} h`, cls: "bg-red-100 text-red-800" };
  return { text: `${h} h`, cls: "bg-warn-soft text-warn" };
}

export function CompareTable() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    apiFetch("/api/compare").then((r) => r.json()).then((d) => setRows(d.rows));
  }, []);
  if (!rows) return <div className="card p-6 text-muted">Running 64 simulations…</div>;
  const homes = rows[0].homes;
  return (
    <div className="card relative overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <caption className="sr-only">Safe hours before indoor heat index reaches Danger, as built and with all passive measures</caption>
        <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3">Heat wave</th>
            {homes.map((h) => <th key={h.key} scope="col" className="px-3 py-3">{h.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.event.key} className="border-t border-line">
              <th scope="row" className="px-4 py-3 text-left font-medium">
                <Link className="hover:underline" href={`/simulate?event=${r.event.key}`}>{r.event.city}</Link>
                <span className="block text-xs font-normal text-muted">{r.event.label} · peak {Math.round(cToF(r.event.peakC))}°F</span>
              </th>
              {r.homes.map((h) => {
                const a = cell(h.base);
                const b = cell(h.upgraded);
                return (
                  <td key={h.key} className="px-3 py-3">
                    <div className="flex items-center gap-1.5 tabular">
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${a.cls}`}>{a.text}</span>
                      <span aria-hidden="true" className="text-muted">→</span>
                      <span className="sr-only">with all passive measures</span>
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${b.cls}`}>{b.text}</span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
