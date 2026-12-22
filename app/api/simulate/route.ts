import { NextResponse } from "next/server";
import { EVENTS } from "@/lib/weather";
import { coolRoom, simulate, summarize } from "@/lib/thermal";
import { UPGRADES } from "@/lib/homes";
import { parseHome, parseScenario } from "@/lib/validate";
import type { WeatherHour } from "@/lib/types";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  let weather: WeatherHour[] | null = null;
  if (typeof b.eventKey === "string") weather = EVENTS.find((e) => e.key === b.eventKey)?.hours ?? null;
  else if (Array.isArray(b.weather)) {
    const w = (b.weather as Record<string, unknown>[]).slice(0, 24 * 21);
    if (w.every((h) => typeof h.t === "string" && [h.tC, h.rh, h.ghi, h.wind].every((x) => typeof x === "number" && Number.isFinite(x))))
      weather = w as unknown as WeatherHour[];
  }
  if (!weather || weather.length < 24) return NextResponse.json({ ok: false, error: "Choose a heat wave or send at least 24 hours of weather." }, { status: 400 });
  const home = parseHome(b.home);
  const sc = parseScenario(b.scenario, weather.length);
  const hours = simulate(home, weather, sc);
  const upgrades = UPGRADES.map((u) => {
    const s = { ...sc, nightVent: sc.nightVent || !!u.nightVent };
    const h = simulate(u.apply(home), weather!, s);
    return { key: u.key, name: u.name, detail: u.detail, summary: summarize(h, s), inC: h.map((x) => x.inC) };
  });
  const battery = typeof b.batteryKWh === "number" && Number.isFinite(b.batteryKWh) ? Math.min(50, Math.max(0, b.batteryKWh)) : 5;
  const roomArea = typeof b.roomArea === "number" && Number.isFinite(b.roomArea) ? Math.min(home.floorArea, Math.max(5, b.roomArea)) : 14;
  return NextResponse.json({
    ok: true,
    home,
    scenario: sc,
    hours,
    summary: summarize(hours, sc),
    upgrades,
    coolRoom: { roomArea, batteryKWh: battery, ...coolRoom(home, weather, sc, roomArea, battery) },
  });
}
