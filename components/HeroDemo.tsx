"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { HourChart } from "./HourChart";
import type { SimHour, SimSummary } from "@/lib/types";

export function HeroDemo() {
  const [d, setD] = useState<{ hours: SimHour[]; summary: SimSummary; upgrades: { key: string; inC: number[]; summary: SimSummary }[] } | null>(null);
  useEffect(() => {
    apiFetch("/api/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventKey: "phoenix-2023", home: { key: "older-house" }, scenario: { outageStartHour: 24, outageHours: 72 } }) })
      .then((r) => r.json())
      .then((x) => x.ok && setD(x));
  }, []);
  if (!d) return <div className="sheet flex h-[340px] items-center justify-center text-muted">Simulating Phoenix, July 2023…</div>;
  const all = d.upgrades.find((u) => u.key === "all")!;
  return (
    <div className="sheet">
      <p className="text-lg font-extrabold">Phoenix, July 2023: a 1960s house in a 3-day blackout</p>
      <HourChart hours={d.hours.slice(0, 120)} compareIn={all.inC.slice(0, 120)} compareLabel="with all passive measures" compact />
      <p className="mt-3 border-t border-line pt-3">
        Indoor heat index reaches <strong className="text-heat">Danger after {d.summary.hoursToDanger ?? "72+"} hours</strong> without power. With a cool roof,
        attic insulation, shading and night ventilation: <strong className="text-sage">{all.summary.hoursToDanger ?? "72+"} hours</strong>.
      </p>
    </div>
  );
}
