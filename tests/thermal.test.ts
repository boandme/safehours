import { describe, expect, it } from "vitest";
import { heatIndexF, rhFromRatio, humidityRatio } from "@/lib/heatindex";
import { params, simulate, summarize } from "@/lib/thermal";
import { HOMES, UPGRADES } from "@/lib/homes";
import { EVENTS } from "@/lib/weather";
import type { Home, WeatherHour } from "@/lib/types";

describe("heat index", () => {
  it("matches the NWS heat index chart", () => {
    expect(Math.round(heatIndexF(90, 60))).toBe(100);
    expect(Math.round(heatIndexF(96, 50))).toBe(108);
    expect(Math.round(heatIndexF(100, 40))).toBe(109);
    expect(Math.round(heatIndexF(86, 90))).toBe(105);
  });
  it("uses the simple formula below 80F", () => {
    expect(heatIndexF(70, 50)).toBeLessThan(80);
  });
  it("humidity ratio round-trips", () => {
    expect(rhFromRatio(30, humidityRatio(30, 45))).toBeCloseTo(45, 6);
  });
});

const flat = (n: number, tC: number, ghi = 0): WeatherHour[] =>
  Array.from({ length: n }, (_, i) => ({ t: `20240101${String(i % 24).padStart(2, "0")}`, tC, rh: 40, ghi, wind: 2 }));

describe("2R2C model physics", () => {
  const h: Home = { ...HOMES[0], internalGainW: 0, windowArea: 0 };
  it("with no gains it relaxes monotonically to the conduction balance (roof sees sol-air temperature)", () => {
    const r = simulate(h, flat(240, 40), { setpointC: 25, outageStartHour: 0, outageHours: 240, nightVent: false, nightAch: 0 });
    const p = params(h);
    const ua = p.UAwall + p.UAinf(h.ach);
    const roofT = 40 - (h.roofType === "attic" ? 0.3 : 1) * 3.9;
    const expected = (ua * 40 + p.UAroof * roofT) / (ua + p.UAroof);
    expect(r[239].inC).toBeCloseTo(expected, 1);
    for (let i = 1; i < r.length; i++) expect(r[i].inC).toBeGreaterThanOrEqual(r[i - 1].inC - 1e-9);
  });
  it("steady state matches the energy balance with internal gains", () => {
    const hg = { ...h, internalGainW: 500 };
    const r = simulate(hg, flat(600, 30), { setpointC: 30, outageStartHour: 0, outageHours: 600, nightVent: false, nightAch: 0 });
    const p = params(hg);
    // roof sees sol-air temperature (30 - 3.9 at night) ; solve UAw(30-T)+UAr(26.1-T)+UAinf(30-T)+500=0
    const ua = p.UAwall + p.UAinf(hg.ach);
    const roofT = 30 - (hg.roofType === "attic" ? 0.3 : 1) * 3.9;
    const expected = (ua * 30 + p.UAroof * roofT + 500) / (ua + p.UAroof);
    expect(r[599].inC).toBeCloseTo(expected, 1);
  });
  it("AC holds the setpoint while the power is on and records a cooling load", () => {
    const r = simulate(HOMES[0], flat(48, 40, 600), { setpointC: 25, outageStartHour: 48, outageHours: 0, nightVent: false, nightAch: 0 });
    expect(r.every((x) => Math.abs(x.inC - 25) < 1e-6)).toBe(true);
    expect(r[30].coolingW).toBeGreaterThan(1000);
  });
});

describe("real heat waves", () => {
  const phx = EVENTS.find((e) => e.key === "phoenix-2023")!;
  const sc = { setpointC: 25, outageStartHour: 24 + 12, outageHours: 72, nightVent: false, nightAch: 5 };
  it("an older house in the Phoenix 2023 heat wave becomes dangerous within the first day of an outage", () => {
    const s = summarize(simulate(HOMES[0], phx.hours, sc), sc);
    expect(s.hoursToDanger).not.toBeNull();
    expect(s.hoursToDanger!).toBeLessThan(24);
    expect(s.peakInC).toBeGreaterThan(38);
  });
  it("a newer house holds out longer than an older one", () => {
    const a = summarize(simulate(HOMES[0], phx.hours, sc), sc);
    const b = summarize(simulate(HOMES[1], phx.hours, sc), sc);
    expect((b.hoursToDanger ?? 999)).toBeGreaterThan(a.hoursToDanger!);
  });
  it("every passive upgrade lowers the peak indoor temperature, and combining them helps most", () => {
    const base = summarize(simulate(HOMES[0], phx.hours, sc), sc).peakInC;
    const peaks = UPGRADES.filter((u) => u.key !== "none").map((u) => {
      const s = { ...sc, nightVent: !!u.nightVent };
      return { k: u.key, p: summarize(simulate(u.apply(HOMES[0]), phx.hours, s), s).peakInC };
    });
    for (const x of peaks) expect(x.p).toBeLessThan(base + 1e-6);
    const all = peaks.find((x) => x.k === "all")!.p;
    for (const x of peaks) expect(all).toBeLessThanOrEqual(x.p + 1e-6);
  });
});

import { coolRoom } from "@/lib/thermal";
import { parseHome, parseScenario } from "@/lib/validate";
import { parsePower } from "@/lib/weather";
describe("cool room and inputs", () => {
  const phx = EVENTS.find((e) => e.key === "phoenix-2023")!;
  const sc = { setpointC: 25, outageStartHour: 24, outageHours: 72, nightVent: false, nightAch: 5 };
  it("a bigger battery covers at least as many hours, and energy scales with room size", () => {
    const a = coolRoom(HOMES[0], phx.hours, sc, 14, 3);
    const b = coolRoom(HOMES[0], phx.hours, sc, 14, 10);
    const c = coolRoom(HOMES[0], phx.hours, sc, 28, 10);
    expect(b.coveredHours).toBeGreaterThanOrEqual(a.coveredHours);
    expect(c.neededKWh).toBeCloseTo(2 * b.neededKWh, 6);
  });
  it("clamps untrusted inputs", () => {
    const h = parseHome({ key: "newer-house", uWall: 99, floorArea: -5 });
    expect(h.uWall).toBe(3);
    expect(h.floorArea).toBe(20);
    const s = parseScenario({ outageStartHour: 500, outageHours: 1000 }, 192);
    expect(s.outageStartHour).toBe(191);
    expect(s.outageHours).toBe(1);
  });
  it("parses NASA POWER responses and rejects junk", () => {
    expect(typeof parsePower({})).toBe("string");
    const p: Record<string, Record<string, number>> = { T2M: {}, RH2M: {}, ALLSKY_SFC_SW_DWN: {}, WS2M: {} };
    for (let i = 0; i < 30; i++) {
      const k = `202407${String(10 + Math.floor(i / 24)).padStart(2, "0")}${String(i % 24).padStart(2, "0")}`;
      p.T2M[k] = 30; p.RH2M[k] = 40; p.ALLSKY_SFC_SW_DWN[k] = i === 3 ? -999 : 100; p.WS2M[k] = 2;
    }
    const r = parsePower({ properties: { parameter: p } });
    expect(Array.isArray(r) && r.length).toBe(29);
  });
});

describe("vulnerable-occupant threshold", () => {
  it("counting to 90F gives fewer safe hours than counting to 103F", () => {
    const phx = EVENTS.find((e) => e.key === "phoenix-2023")!;
    const sc = { setpointC: 25, outageStartHour: 24, outageHours: 72, nightVent: false, nightAch: 5 };
    const h = simulate(HOMES[0], phx.hours, sc);
    expect(summarize(h, { ...sc, thresholdF: 90 }).hoursToDanger!).toBeLessThan(summarize(h, sc).hoursToDanger!);
  });
});
