import { CATEGORIES, category, cToF, heatIndexF, humidityRatio, rhFromRatio } from "./heatindex";
import type { Home, Scenario, SimHour, SimSummary, WeatherHour } from "./types";

const RHO_CP = 1.2 * 1005; // J/(m3 K), air
const AIR_CAP_FACTOR = 5; // indoor air plus furniture and light contents, multiple of air heat capacity
const H_MASS = 3.0; // W/(m2 K) convective coupling air <-> mass, per m2 of exposed mass surface
const MASS_SURFACE_PER_FLOOR = 2.5; // m2 of internal mass surface per m2 floor
const WINDOW_SOLAR_FACTOR = 0.15; // average fraction of horizontal irradiance reaching mixed-orientation glazing
/** A ventilated attic passes on part of the roof deck's excess over outdoor air to the ceiling. */
export const ATTIC_FACTOR = 0.3;
const LONGWAVE_ROOF_K = 3.9; // K, sol-air long-wave correction for horizontal surfaces

export interface Params {
  Ca: number; // J/K
  Cm: number; // J/K
  UAwall: number; // W/K (walls + windows)
  UAroof: number;
  UAinf: (ach: number) => number;
  Hm: number; // W/K air-mass
  volume: number;
}

export function params(h: Home): Params {
  const volume = h.floorArea * h.height;
  return {
    Ca: AIR_CAP_FACTOR * RHO_CP * volume,
    Cm: h.massPerFloor * 1000 * h.floorArea,
    UAwall: h.uWall * h.wallArea + h.uWindow * h.windowArea,
    UAroof: h.uRoof * h.roofArea,
    UAinf: (ach: number) => (RHO_CP * volume * ach) / 3600,
    Hm: H_MASS * MASS_SURFACE_PER_FLOOR * h.floorArea,
    volume,
  };
}

/** Outdoor convective coefficient (W/m2K) from wind speed, a simple linear correlation. */
export const hOut = (wind: number) => 5.7 + 3.8 * Math.max(0, wind);

/** Sol-air temperature of the roof surface (deg C). */
export function solAir(tC: number, ghi: number, wind: number, absorptance: number): number {
  return tC + (absorptance * ghi) / hOut(wind) - LONGWAVE_ROOF_K;
}

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

/**
 * Simulate indoor conditions hour by hour (1-minute explicit Euler sub-steps on a 2R2C network).
 * Before the outage, an air conditioner holds the setpoint (unlimited capacity; its load is recorded).
 */
export function simulate(home: Home, weather: WeatherHour[], sc: Scenario): SimHour[] {
  const p = params(home);
  const out: SimHour[] = [];
  let Ta = sc.setpointC;
  let Tm = sc.setpointC;
  let wIn = humidityRatio(sc.setpointC, 50);
  const dt = 60; // s
  const steps = 60;
  const occMoist = 0.00004 * Math.max(1, home.internalGainW / 100); // kg/s rough occupant moisture
  for (let i = 0; i < weather.length; i++) {
    const a = weather[i];
    const b = weather[Math.min(weather.length - 1, i + 1)];
    const powerOn = i < sc.outageStartHour || i >= sc.outageStartHour + sc.outageHours;
    let coolJ = 0;
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      const To = lerp(a.tC, b.tC, f);
      const ghi = lerp(a.ghi, b.ghi, f);
      const wind = lerp(a.wind, b.wind, f);
      const wOut = humidityRatio(To, lerp(a.rh, b.rh, f));
      const hourOfDay = (Number(a.t.slice(8, 10)) + f) % 24;
      const night = hourOfDay >= 20 || hourOfDay < 7;
      const vent = !powerOn && sc.nightVent && night && To < Ta - 0.5;
      const ach = home.ach + (vent ? sc.nightAch : 0);
      const solarWin = home.windowArea * home.shgc * ghi * WINDOW_SOLAR_FACTOR;
      const sa = solAir(To, ghi, wind, home.roofAbsorptance);
      const roofT = home.roofType === "attic" ? To + ATTIC_FACTOR * (sa - To) : sa;
      const qRoof = p.UAroof * (roofT - Ta);
      const qAir =
        p.UAwall * (To - Ta) + qRoof + p.UAinf(ach) * (To - Ta) + p.Hm * (Tm - Ta) + 0.3 * solarWin + home.internalGainW;
      const qMass = p.Hm * (Ta - Tm) + 0.7 * solarWin;
      if (powerOn) {
        // AC removes whatever heat would raise the air above setpoint
        const free = Ta + (qAir * dt) / p.Ca;
        if (free > sc.setpointC) {
          coolJ += (free - sc.setpointC) * p.Ca;
          Ta = sc.setpointC;
        } else Ta = free;
        wIn = humidityRatio(Ta, 50);
      } else {
        Ta += (qAir * dt) / p.Ca;
        const mAir = 1.2 * p.volume;
        wIn += ((p.UAinf(ach) / RHO_CP) * 1.2 * (wOut - wIn) * dt + occMoist * dt) / mAir;
      }
      Tm += (qMass * dt) / p.Cm;
    }
    const inRh = rhFromRatio(Ta, wIn);
    out.push({
      t: a.t,
      outC: a.tC,
      outRh: a.rh,
      inC: Ta,
      inRh,
      hiF: heatIndexF(cToF(Ta), inRh),
      powerOn,
      coolingW: coolJ / 3600,
    });
  }
  return out;
}

export function summarize(hours: SimHour[], sc: Scenario): SimSummary {
  const outage = hours.slice(sc.outageStartHour, sc.outageStartHour + sc.outageHours);
  const first = (min: number) => {
    const i = outage.findIndex((h) => h.hiF >= min);
    return i < 0 ? null : i + 1;
  };
  const byCat: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
  for (const h of outage) byCat[category(h.hiF).key]++;
  const on = hours.filter((h) => h.powerOn);
  return {
    hoursToDanger: first(sc.thresholdF ?? 103),
    hoursToExtremeCaution: first(90),
    peakInC: Math.max(...outage.map((h) => h.inC)),
    peakHiF: Math.max(...outage.map((h) => h.hiF)),
    hoursByCategory: byCat,
    avgCoolingKW: on.length ? on.reduce((s, h) => s + h.coolingW, 0) / on.length / 1000 : 0,
  };
}

/**
 * Battery-powered "cool room": a small AC keeps one room at the setpoint. Its electricity is the room's share
 * (by floor area) of the whole-house cooling load at that hour, divided by the AC's coefficient of performance.
 */
export function coolRoom(home: Home, weather: WeatherHour[], sc: Scenario, roomArea: number, batteryKWh: number, cop = 2.8) {
  const powered = simulate(home, weather, { ...sc, outageHours: 0, outageStartHour: weather.length });
  const frac = Math.min(1, roomArea / home.floorArea);
  const window = powered.slice(sc.outageStartHour, sc.outageStartHour + sc.outageHours);
  const elecW = window.map((h) => (h.coolingW * frac) / cop);
  const neededKWh = elecW.reduce((s, w) => s + w, 0) / 1000;
  let left = batteryKWh * 1000;
  let covered = 0;
  for (const w of elecW) {
    if (left < w) break;
    left -= w;
    covered++;
  }
  return { neededKWh, coveredHours: covered, avgW: elecW.length ? elecW.reduce((a, b) => a + b, 0) / elecW.length : 0 };
}
