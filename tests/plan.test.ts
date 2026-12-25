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

describe("riskWindows", () => {
  const mk = (his: number[], on: number[] = []) =>
    his.map((hiF, i) => ({ t: `20230715${String(i).padStart(2, "0")}`, outC: 30, outRh: 30, inC: 30, inRh: 30, hiF, powerOn: on.includes(i), coolingW: 0 }));
  it("groups consecutive outage hours at or above the threshold", async () => {
    const { riskWindows } = await import("@/lib/plan");
    const w = riskWindows(mk([90, 104, 106, 99, 103, 110, 95]), 0, 7, 103);
    expect(w).toEqual([
      { from: "2023071501", to: "2023071502", hours: 2, peakHiF: 106 },
      { from: "2023071504", to: "2023071505", hours: 2, peakHiF: 110 },
    ]);
  });
  it("ignores hours outside the outage and hours with power", async () => {
    const { riskWindows } = await import("@/lib/plan");
    expect(riskWindows(mk([110, 110, 110, 110], [1]), 1, 2, 103)).toEqual([{ from: "2023071502", to: "2023071502", hours: 1, peakHiF: 110 }]);
    expect(riskWindows(mk([80, 85]), 0, 2, 103)).toEqual([]);
  });
});
