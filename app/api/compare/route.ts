import { NextResponse } from "next/server";
import { EVENTS } from "@/lib/weather";
import { HOMES, UPGRADES } from "@/lib/homes";
import { simulate, summarize } from "@/lib/thermal";

export const dynamic = "force-static";

/** Safe hours for every archetype in every bundled heat wave, as built and with all passive measures. */
export async function GET() {
  const sc = { setpointC: 25, outageStartHour: 24, outageHours: 72, nightVent: false, nightAch: 5 };
  const all = UPGRADES.find((u) => u.key === "all")!;
  const rows = EVENTS.map((e) => ({
    event: { key: e.key, city: e.city, label: e.label, peakC: Math.max(...e.hours.map((h) => h.tC)) },
    homes: HOMES.map((h) => {
      const base = summarize(simulate(h, e.hours, sc), sc);
      const s2 = { ...sc, nightVent: true };
      const up = summarize(simulate(all.apply(h), e.hours, s2), s2);
      return { key: h.key, name: h.name, base: base.hoursToDanger, upgraded: up.hoursToDanger, peakC: base.peakInC, peakUpC: up.peakInC };
    }),
  }));
  return NextResponse.json({ scenario: sc, rows });
}
