import data from "@/data/events.json";
import type { WeatherHour } from "./types";

export interface HeatEvent {
  key: string;
  city: string;
  lat: number;
  lon: number;
  label: string;
  start: string;
  end: string;
  hours: WeatherHour[];
}

type Raw = { events: { key: string; city: string; lat: number; lon: number; label: string; start: string; end: string; hours: [string, number, number, number, number][] }[] };

export const EVENTS: HeatEvent[] = (data as unknown as Raw).events.map((e) => ({
  ...e,
  hours: e.hours.map(([t, tC, rh, ghi, wind]) => ({ t, tC, rh, ghi, wind })),
}));

export function parsePower(json: unknown): WeatherHour[] | string {
  const p = (json as { properties?: { parameter?: Record<string, Record<string, number>> } })?.properties?.parameter;
  if (!p?.T2M || !p.RH2M || !p.ALLSKY_SFC_SW_DWN || !p.WS2M) return "Unexpected response from NASA POWER.";
  const hours = Object.keys(p.T2M).sort();
  const out: WeatherHour[] = [];
  for (const t of hours) {
    const row = { t, tC: p.T2M[t], rh: p.RH2M[t], ghi: Math.max(0, p.ALLSKY_SFC_SW_DWN[t]), wind: p.WS2M[t] };
    if ([row.tC, row.rh, row.ghi, row.wind].some((v) => v === undefined || v <= -900)) continue;
    out.push(row);
  }
  return out.length >= 24 ? out : "NASA POWER returned too little data for those dates.";
}
