import { NextResponse } from "next/server";
import { parsePower } from "@/lib/weather";

/** Proxy to the NASA POWER hourly API (public, no key) for any location and up to 14 days. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get("lat"));
  const lon = Number(u.searchParams.get("lon"));
  const start = u.searchParams.get("start") ?? "";
  const end = u.searchParams.get("end") ?? "";
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return NextResponse.json({ ok: false, error: "Latitude and longitude are required." }, { status: 400 });
  if (!/^\d{8}$/.test(start) || !/^\d{8}$/.test(end)) return NextResponse.json({ ok: false, error: "Dates must be YYYYMMDD." }, { status: 400 });
  const d0 = Date.parse(`${start.slice(0, 4)}-${start.slice(4, 6)}-${start.slice(6)}`);
  const d1 = Date.parse(`${end.slice(0, 4)}-${end.slice(4, 6)}-${end.slice(6)}`);
  if (!(d1 >= d0) || d1 - d0 > 13 * 86400000) return NextResponse.json({ ok: false, error: "Choose 2 to 14 days." }, { status: 400 });
  const url = `https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=T2M,RH2M,ALLSKY_SFC_SW_DWN,WS2M&community=RE&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON&time-standard=LST`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
    if (!r.ok) return NextResponse.json({ ok: false, error: `NASA POWER returned ${r.status}. Try different dates.` }, { status: 502 });
    const hours = parsePower(await r.json());
    if (typeof hours === "string") return NextResponse.json({ ok: false, error: hours }, { status: 502 });
    return NextResponse.json({ ok: true, hours }, { headers: { "Cache-Control": "public, max-age=86400" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Couldn't reach NASA POWER. Use one of the bundled heat waves." }, { status: 502 });
  }
}
