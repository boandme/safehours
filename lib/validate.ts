import { HOMES } from "./homes";
import type { Home, Scenario } from "./types";

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function parseHome(v: unknown): Home {
  const base = HOMES.find((h) => h.key === (v as { key?: string })?.key) ?? HOMES[0];
  if (!v || typeof v !== "object") return base;
  const r = v as Record<string, unknown>;
  return {
    ...base,
    floorArea: num(r.floorArea, 20, 600, base.floorArea),
    height: num(r.height, 2, 4, base.height),
    wallArea: num(r.wallArea, 0, 800, base.wallArea),
    uWall: num(r.uWall, 0.1, 3, base.uWall),
    roofArea: num(r.roofArea, 0, 600, base.roofArea),
    roofType: r.roofType === "flat" || r.roofType === "attic" ? r.roofType : base.roofType,
    uRoof: num(r.uRoof, 0.05, 3, base.uRoof),
    roofAbsorptance: num(r.roofAbsorptance, 0.1, 0.95, base.roofAbsorptance),
    windowArea: num(r.windowArea, 0, 200, base.windowArea),
    uWindow: num(r.uWindow, 0.8, 6, base.uWindow),
    shgc: num(r.shgc, 0.1, 0.9, base.shgc),
    ach: num(r.ach, 0.1, 5, base.ach),
    massPerFloor: num(r.massPerFloor, 10, 300, base.massPerFloor),
    internalGainW: num(r.internalGainW, 0, 2000, base.internalGainW),
  };
}

export function parseScenario(v: unknown, nHours: number): Scenario {
  const r = (v ?? {}) as Record<string, unknown>;
  const start = Math.round(num(r.outageStartHour, 0, nHours - 1, Math.min(24, nHours - 1)));
  return {
    setpointC: num(r.setpointC, 18, 30, 25),
    outageStartHour: start,
    outageHours: Math.round(num(r.outageHours, 1, nHours - start, Math.min(72, nHours - start))),
    nightVent: r.nightVent === true,
    nightAch: num(r.nightAch, 0, 20, 5),
    thresholdF: r.thresholdF === 90 ? 90 : 103,
  };
}
