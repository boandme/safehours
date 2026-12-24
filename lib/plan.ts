import type { SimHour, SimSummary } from "./types";

export interface PlanInput {
  hours: SimHour[];
  summary: SimSummary;
  scenario: { outageStartHour: number; outageHours: number };
  upgrades: { key: string; name: string; summary: SimSummary }[];
  coolRoom: { batteryKWh: number; neededKWh: number; coveredHours: number };
}

export interface OutagePlan {
  /** Timestamp (YYYYMMDDHH) of the first outage hour at or above the threshold, or null if it never gets there. */
  deadline: string | null;
  safeHours: number | null;
  /** Best single upgrade (not the "all passive measures" bundle): most safe hours, then lowest peak. */
  best: { name: string; safeHours: number | null; gained: number } | null;
  /** True when every passive upgrade together still doesn't keep the home safe for the whole outage. */
  passiveNotEnough: boolean;
  battery: { kWh: number; coversAll: boolean; coveredHours: number; neededKWh: number };
}

const hoursOf = (s: SimSummary, outage: number) => s.hoursToDanger ?? outage;

export function outagePlan(r: PlanInput): OutagePlan {
  const T = r.scenario.outageHours;
  const safe = r.summary.hoursToDanger;
  const deadline = safe === null ? null : r.hours[r.scenario.outageStartHour + safe - 1]?.t ?? null;
  const singles = r.upgrades.filter((u) => u.key !== "none" && u.key !== "all");
  const base = hoursOf(r.summary, T);
  const sorted = [...singles].sort((a, b) => hoursOf(b.summary, T) - hoursOf(a.summary, T) || a.summary.peakHiF - b.summary.peakHiF);
  const top = sorted[0];
  const best = top && hoursOf(top.summary, T) > base ? { name: top.name, safeHours: top.summary.hoursToDanger, gained: hoursOf(top.summary, T) - base } : null;
  const all = r.upgrades.find((u) => u.key === "all");
  return {
    deadline,
    safeHours: safe,
    best,
    passiveNotEnough: safe !== null && !!all && all.summary.hoursToDanger !== null,
    battery: { kWh: r.coolRoom.batteryKWh, coversAll: r.coolRoom.coveredHours >= T, coveredHours: r.coolRoom.coveredHours, neededKWh: r.coolRoom.neededKWh },
  };
}
