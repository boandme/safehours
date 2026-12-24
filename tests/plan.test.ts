import { describe, expect, it } from "vitest";
import { outagePlan, type PlanInput } from "@/lib/plan";
import type { SimSummary } from "@/lib/types";

const S = (h: number | null, peak = 100): SimSummary => ({ hoursToDanger: h, hoursToExtremeCaution: null, peakInC: 30, peakHiF: peak, hoursByCategory: {}, avgCoolingKW: 0 });
const hours = Array.from({ length: 120 }, (_, i) => ({ t: `2024070${Math.floor(i / 24) + 1}${String(i % 24).padStart(2, "0")}`, outC: 30, outRh: 50, inC: 30, inRh: 50, hiF: 90, powerOn: true, coolingW: 0 }));
const base = (over: Partial<PlanInput> = {}): PlanInput => ({
  hours,
  summary: S(15),
  scenario: { outageStartHour: 24, outageHours: 72 },
  upgrades: [
    { key: "none", name: "As built", summary: S(15) },
    { key: "roof", name: "Cool roof", summary: S(null, 93) },
    { key: "attic", name: "Attic insulation", summary: S(null, 95) },
    { key: "shade", name: "Window shading", summary: S(17) },
    { key: "all", name: "All passive measures", summary: S(null, 89) },
  ],
  coolRoom: { batteryKWh: 5, neededKWh: 6.4, coveredHours: 56 },
  ...over,
});

describe("outagePlan", () => {
  it("gives the hour the home first reaches the threshold", () => {
    // power fails at hour 24 (Jul 2, 00:00); 15 safe hours → the 15th outage hour is 14:00
    expect(outagePlan(base()).deadline).toBe("2024070214");
  });
  it("picks the best single upgrade, breaking ties by the lower peak", () => {
    const p = outagePlan(base());
    expect(p.best).toEqual({ name: "Cool roof", safeHours: null, gained: 57 });
    expect(p.passiveNotEnough).toBe(false);
  });
  it("has no deadline when the home never reaches the threshold", () => {
    const p = outagePlan(base({ summary: S(null) }));
    expect(p.deadline).toBeNull();
    expect(p.best).toBeNull();
  });
  it("says when passive upgrades are not enough and whether the battery covers the outage", () => {
    const p = outagePlan(base({ upgrades: [{ key: "all", name: "All", summary: S(30) }, { key: "roof", name: "Cool roof", summary: S(20) }] }));
    expect(p.passiveNotEnough).toBe(true);
    expect(p.battery.coversAll).toBe(false);
  });
});
