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
  if (h < 24) return { text: `${h} h`, cls: "bg-heat-soft text-heat" };
  return { text: `${h} h`, cls: "bg-warn-soft text-warn" };
}

export function CompareTable() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    apiFetch("/api/compare").then((r) => r.json()).then((d) => setRows(d.rows));
  }, []);
  if (!rows) return <div className="card p-6 text-muted">Running 64 simulations…</div>;
  const homes = rows[0].homes;
  const csv = () => {
    const head = ["heat_wave", "peak_outdoor_F", ...homes.flatMap((h) => [`${h.name} as built (h)`, `${h.name} all passive (h)`])];
    const body = rows.map((r) => [
      `${r.event.city} ${r.event.label}`,
      Math.round(cToF(r.event.peakC)),
      ...r.homes.flatMap((h) => [h.base ?? "72+", h.upgraded ?? "72+"]),
    ]);
    const q = (v: string | number) => (typeof v === "string" && /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
    const blob = new Blob([[head, ...body].map((row) => row.map(q).join(",")).join("\n") + "\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "safehours-compare.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <button className="btn btn-ghost" onClick={csv}>Download as CSV</button>
      <span className="text-muted">Safe hours for every heat wave and home, for a report or a spreadsheet.</span>
    </div>
    <div className="sheet relative overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <caption className="sr-only">Safe hours before indoor heat index reaches Danger, as built and with all passive measures</caption>
        <thead className="border-b-2 border-ink text-left text-sm text-muted">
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
                <span className="block text-sm font-normal text-muted">{r.event.label} · peak {Math.round(cToF(r.event.peakC))}°F</span>
              </th>
              {r.homes.map((h) => {
                const a = cell(h.base);
                const b = cell(h.upgraded);
                return (
                  <td key={h.key} className="px-3 py-3">
                    <div className="flex items-center gap-1.5 tabular">
                      <span className={`px-1.5 py-0.5 font-semibold ${a.cls}`}>{a.text}</span>
                      <span aria-hidden="true" className="text-muted">→</span>
                      <span className="sr-only">with all passive measures</span>
                      <span className={`px-1.5 py-0.5 font-semibold ${b.cls}`}>{b.text}</span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-ink">
          <tr>
            <th scope="row" className="px-4 py-3 text-left font-bold">Heat waves where it fails within a day</th>
            {homes.map((h, j) => {
              const base = rows.filter((r) => r.homes[j].base !== null && r.homes[j].base! < 24).length;
              const up = rows.filter((r) => r.homes[j].upgraded !== null && r.homes[j].upgraded! < 24).length;
              return (
                <td key={h.key} className="px-3 py-3 tabular">
                  <span className="font-bold">{base} of {rows.length}</span> as built, <span className="font-bold">{up}</span> with all passive measures
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
    </>
  );
}
