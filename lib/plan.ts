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

export interface RiskWindow {
  /** First and last hour (YYYYMMDDHH) at or above the threshold, inclusive. */
  from: string;
  to: string;
  hours: number;
  peakHiF: number;
}

/**
 * Stretches of the outage when the indoor heat index is at or above `thresholdF`, in time order.
 * Hours with the power on are never counted.
 */
export function riskWindows(hours: SimHour[], outageStartHour: number, outageHours: number, thresholdF: number): RiskWindow[] {
  const out: RiskWindow[] = [];
  let cur: RiskWindow | null = null;
  const end = Math.min(hours.length, outageStartHour + outageHours);
  for (let i = Math.max(0, outageStartHour); i < end; i++) {
    const h = hours[i];
    if (!h.powerOn && h.hiF >= thresholdF) {
      if (!cur) cur = { from: h.t, to: h.t, hours: 0, peakHiF: h.hiF };
      cur.to = h.t;
      cur.hours++;
      cur.peakHiF = Math.max(cur.peakHiF, h.hiF);
    } else if (cur) {
      out.push(cur);
      cur = null;
    }
  }
  if (cur) out.push(cur);
  return out;
}
