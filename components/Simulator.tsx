"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useMemo, useState } from "react";
import { CategoryBar, HourChart } from "./HourChart";
import { HOMES } from "@/lib/homes";
import { EVENTS } from "@/lib/weather";
import { cToF } from "@/lib/heatindex";
import { outagePlan } from "@/lib/plan";
import type { Home, SimHour, SimSummary, WeatherHour } from "@/lib/types";

interface UpgradeRes {
  key: string;
  name: string;
  detail: string;
  summary: SimSummary;
  inC: number[];
}
interface Res {
  ok: true;
  home: Home;
  hours: SimHour[];
  summary: SimSummary;
  upgrades: UpgradeRes[];
  coolRoom: { roomArea: number; batteryKWh: number; neededKWh: number; coveredHours: number; avgW: number };
  scenario: { outageStartHour: number; outageHours: number };
}

const EDIT: { k: keyof Home; label: string; step: number; unit: string }[] = [
  { k: "floorArea", label: "Floor area", step: 5, unit: "m²" },
  { k: "uWall", label: "Wall U-value", step: 0.05, unit: "W/m²K" },
  { k: "uRoof", label: "Roof/ceiling U-value", step: 0.05, unit: "W/m²K" },
  { k: "roofAbsorptance", label: "Roof solar absorptance", step: 0.05, unit: "0–1" },
  { k: "windowArea", label: "Window area", step: 1, unit: "m²" },
  { k: "shgc", label: "Window SHGC", step: 0.05, unit: "0–1" },
  { k: "ach", label: "Air leakage", step: 0.1, unit: "ACH" },
  { k: "massPerFloor", label: "Thermal mass", step: 10, unit: "kJ/m²K" },
];

const label = (t: string) =>
  new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10))).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", timeZone: "UTC" });

const fmtH = (h: number | null, max: number) => (h === null ? `> ${max} h` : `${h} h`);

export function Simulator({ initialEvent = "phoenix-2023" }: { initialEvent?: string }) {
  const [eventKey, setEventKey] = useState(initialEvent);
  const [custom, setCustom] = useState<{ hours: WeatherHour[]; name: string } | null>(null);
  const [home, setHome] = useState<Home>(HOMES[0]);
  const [start, setStart] = useState(24);
  const [dur, setDur] = useState(72);
  const [battery, setBattery] = useState(5);
  const [threshold, setThreshold] = useState<103 | 90>(103);
  const [unit, setUnit] = useState<"F" | "C">("F");
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cmp, setCmp] = useState("all");
  const [loc, setLoc] = useState({ lat: "33.45", lon: "-112.07", start: "20240710", end: "20240716" });
  const [fetching, setFetching] = useState(false);
  const weather = custom?.hours ?? EVENTS.find((e) => e.key === eventKey)?.hours ?? EVENTS[0].hours;

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      apiFetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(custom ? { weather: custom.hours } : { eventKey }), home, scenario: { outageStartHour: start, outageHours: dur, thresholdF: threshold }, batteryKWh: battery }),
        signal: ctrl.signal,
      })
        .then((r) => r.json())
        .then((d) => (d.ok ? (setRes(d), setErr(null)) : setErr(d.error)))
        .catch((e) => e.name !== "AbortError" && setErr("Couldn't reach the simulator."));
    }, 150);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [eventKey, custom, home, start, dur, battery, threshold]);

  const maxStart = weather.length - 2;
  const safeStart = Math.min(start, maxStart);
  const sorted = useMemo(() => (res ? [...res.upgrades].sort((a, b) => (b.summary.hoursToDanger ?? 999) - (a.summary.hoursToDanger ?? 999)) : []), [res]);
  const cmpUp = res?.upgrades.find((u) => u.key === cmp);
  const deg = (c: number) => (unit === "F" ? `${Math.round(cToF(c))}°F` : `${c.toFixed(1)}°C`);
  const ev = EVENTS.find((e) => e.key === eventKey);

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <aside className="space-y-4 lg:col-span-1">
        <div className="card space-y-3 p-4">
          <div>
            <label className="label" htmlFor="ev">Heat wave</label>
            <select id="ev" className="field" value={custom ? "custom" : eventKey} onChange={(e) => { if (e.target.value !== "custom") { setCustom(null); setEventKey(e.target.value); } }}>
              {EVENTS.map((e) => <option key={e.key} value={e.key}>{e.city} · {e.label}</option>)}
              {custom && <option value="custom">{custom.name}</option>}
            </select>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-brand">Use any location and dates</summary>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["lat", "lon", "start", "end"] as const).map((k) => (
                <div key={k}>
                  <label className="label" htmlFor={`loc-${k}`}>{k === "lat" ? "Latitude" : k === "lon" ? "Longitude" : k === "start" ? "Start (YYYYMMDD)" : "End (YYYYMMDD)"}</label>
                  <input id={`loc-${k}`} className="field tabular" value={loc[k]} onChange={(e) => setLoc({ ...loc, [k]: e.target.value })} />
                </div>
              ))}
            </div>
            <button
              className="btn btn-ghost mt-2 w-full"
              disabled={fetching}
              onClick={async () => {
                setFetching(true);
                setErr(null);
                const r = await apiFetch(`/api/weather?lat=${loc.lat}&lon=${loc.lon}&start=${loc.start}&end=${loc.end}`).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
                setFetching(false);
                if (!r.ok) return setErr(r.error);
                setCustom({ hours: r.hours, name: `${loc.lat}, ${loc.lon} · ${loc.start}–${loc.end}` });
                setStart(Math.min(24, r.hours.length - 2));
                setDur(Math.min(72, r.hours.length - 24));
              }}
            >
              {fetching ? "Fetching from NASA POWER…" : "Fetch weather"}
            </button>
          </details>
          <div>
            <label className="label" htmlFor="home">Home</label>
            <select id="home" className="field" value={home.key} onChange={(e) => setHome(HOMES.find((h) => h.key === e.target.value)!)}>
              {HOMES.map((h) => <option key={h.key} value={h.key}>{h.name}</option>)}
            </select>
            <p className="mt-1 text-xs text-muted">{home.description}</p>
          </div>
          <div>
            <label className="label" htmlFor="start">Power fails at <span className="normal-case tabular">{label(weather[safeStart].t)}</span></label>
            <input id="start" type="range" min={0} max={maxStart} value={safeStart} onChange={(e) => setStart(Number(e.target.value))} className="w-full accent-[#c2410c]" />
          </div>
          <div>
            <label className="label" htmlFor="dur">Outage length <span className="normal-case tabular">{Math.min(dur, weather.length - safeStart)} h</span></label>
            <input id="dur" type="range" min={6} max={Math.max(6, weather.length - safeStart)} step={6} value={Math.min(dur, weather.length - safeStart)} onChange={(e) => setDur(Number(e.target.value))} className="w-full accent-[#c2410c]" />
          </div>
          <fieldset>
            <legend className="label">Who lives here?</legend>
            <div className="space-y-1 text-sm">
              <label className="flex items-start gap-2"><input type="radio" name="occ" className="mt-1" checked={threshold === 103} onChange={() => setThreshold(103)} />Healthy adults: count hours until heat index Danger (103°F)</label>
              <label className="flex items-start gap-2"><input type="radio" name="occ" className="mt-1" checked={threshold === 90} onChange={() => setThreshold(90)} />Older adult, infant or someone medically vulnerable: count until Extreme caution (90°F)</label>
            </div>
          </fieldset>
          <div className="flex gap-2" role="group" aria-label="Units">
            {(["F", "C"] as const).map((u) => <button key={u} className={`btn flex-1 !py-1.5 text-xs ${unit === u ? "btn-primary" : "btn-ghost"}`} aria-pressed={unit === u} onClick={() => setUnit(u)}>°{u}</button>)}
          </div>
        </div>
        <details className="card p-4 text-sm">
          <summary className="cursor-pointer font-semibold">Edit the home&apos;s physics</summary>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {EDIT.map((f) => (
              <div key={f.k}>
                <label className="label" htmlFor={`h-${f.k}`}>{f.label} <span className="normal-case">({f.unit})</span></label>
                <input id={`h-${f.k}`} type="number" step={f.step} className="field tabular" value={home[f.k] as number} onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) setHome({ ...home, [f.k]: v, ...(f.k === "floorArea" ? { roofArea: v } : {}) });
                }} />
              </div>
            ))}
          </div>
        </details>
      </aside>

      <div className="space-y-5 lg:col-span-3">
        {err && <div role="alert" className="rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-dark">{err}</div>}
        {res && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className={`card p-4 ${res.summary.hoursToDanger !== null && res.summary.hoursToDanger < 24 ? "border-brand/50 bg-brand-soft" : ""}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Safe hours after the power fails</p>
                <p className="mt-1 text-4xl font-semibold tabular text-brand">{fmtH(res.summary.hoursToDanger, res.scenario.outageHours)}</p>
                <p className="text-xs text-muted">until indoor heat index first reaches {threshold === 103 ? "Danger (103°F)" : "Extreme caution (90°F)"}</p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Hottest indoors</p>
                <p className="mt-1 text-4xl font-semibold tabular">{deg(res.summary.peakInC)}</p>
                <p className="text-xs text-muted tabular">peak heat index {unit === "F" ? `${Math.round(res.summary.peakHiF)}°F` : `${(((res.summary.peakHiF - 32) * 5) / 9).toFixed(1)}°C`}</p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Hours at Danger or worse</p>
                <p className="mt-1 text-4xl font-semibold tabular">{(res.summary.hoursByCategory["danger"] ?? 0) + (res.summary.hoursByCategory["extreme-danger"] ?? 0)} h</p>
                <p className="text-xs text-muted">of the {res.scenario.outageHours}-hour outage</p>
              </div>
            </div>
            <PlanCard res={res} threshold={threshold} />
            <section className="card p-4 sm:p-5" aria-labelledby="ch-h">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="ch-h" className="font-semibold">{custom ? custom.name : `${ev?.city} · ${ev?.label}`} · {res.home.name}</h2>
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-muted">Compare with</span>
                  <select className="field !w-auto" value={cmp} onChange={(e) => setCmp(e.target.value)} aria-label="Compare with upgrade">
                    {res.upgrades.filter((u) => u.key !== "none").map((u) => <option key={u.key} value={u.key}>{u.name}</option>)}
                  </select>
                </label>
              </div>
              <HourChart hours={res.hours} compareIn={cmpUp?.inC} compareLabel={`indoor air with ${cmpUp?.name.toLowerCase()}`} unit={unit} />
              <div className="mt-4"><CategoryBar hoursByCategory={res.summary.hoursByCategory} total={res.scenario.outageHours} /></div>
            </section>
            <div className="grid gap-5 lg:grid-cols-5">
              <section className="card overflow-hidden lg:col-span-3" aria-labelledby="up-h">
                <h2 id="up-h" className="border-b border-line px-5 py-3 font-semibold">Which upgrade buys the most safe hours?</h2>
                <ul className="divide-y divide-line">
                  {sorted.map((u) => {
                    const h = u.summary.hoursToDanger ?? res.scenario.outageHours;
                    return (
                      <li key={u.key} className="px-5 py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium">{u.name}</span>
                          <span className="text-sm tabular"><strong>{fmtH(u.summary.hoursToDanger, res.scenario.outageHours)}</strong> · peak {deg(u.summary.peakInC)}</span>
                        </div>
                        <div className="mt-1.5 h-2 rounded-full bg-paper" aria-hidden="true">
                          <div className={`h-2 rounded-full ${u.key === "none" ? "bg-ink/40" : "bg-sage"}`} style={{ width: `${(h / res.scenario.outageHours) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted">{u.detail}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section className="card space-y-3 p-5 lg:col-span-2" aria-labelledby="cr-h">
                <h2 id="cr-h" className="font-semibold">Battery-powered cool room</h2>
                <p className="text-sm text-muted">
                  A small air conditioner keeps one {res.coolRoom.roomArea} m² room at 25°C (77°F), running on a home battery.
                </p>
                <div>
                  <label className="label" htmlFor="bat">Battery size <span className="normal-case tabular">{battery} kWh</span></label>
                  <input id="bat" type="range" min={1} max={30} value={battery} onChange={(e) => setBattery(Number(e.target.value))} className="w-full accent-[#1f6f8b]" />
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm tabular">
                  <div className="rounded-lg bg-paper p-3"><dt className="text-muted">Covers</dt><dd className="text-2xl font-semibold text-sage">{res.coolRoom.coveredHours} h</dd></div>
                  <div className="rounded-lg bg-paper p-3"><dt className="text-muted">Whole outage needs</dt><dd className="text-2xl font-semibold">{res.coolRoom.neededKWh.toFixed(1)} kWh</dd></div>
                </dl>
                <p className="text-xs text-muted">Average draw {Math.round(res.coolRoom.avgW)} W (AC efficiency COP 2.8). Batteries also need to run a fridge and phones; plan extra.</p>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PlanCard({ res, threshold }: { res: Res; threshold: 103 | 90 }) {
  const p = outagePlan(res);
  const T = res.scenario.outageHours;
  const level = threshold === 103 ? "Danger" : "Extreme caution";
  const all = res.upgrades.find((u) => u.key === "all");
  return (
    <section aria-labelledby="plan-h" className="card border-2 border-ink/80 p-4 sm:p-5">
      <h2 id="plan-h" className="text-xs font-semibold uppercase tracking-wide text-muted">What this means for this outage</h2>
      <ul className="mt-2 space-y-2 text-sm">
        <li>
          {p.deadline ? (
            <>
              <strong className="text-base text-brand">Be somewhere cool by {label(p.deadline)}.</strong>{" "}
              <span className="text-muted">
                (Local standard time, as in the weather data.) That is {p.safeHours} hours after the power fails, when the indoor heat index first reaches {level}.
                {threshold === 103 && " For an older adult, an infant or someone medically vulnerable, choose the stricter setting on the left."}
              </span>
            </>
          ) : (
            <strong className="text-base">This home stays below {level} for the whole {T}-hour outage.</strong>
          )}
        </li>
        {p.best && (
          <li>
            <strong>Biggest single fix: {p.best.name}.</strong>{" "}
            <span className="text-muted">
              {p.best.safeHours === null ? `It keeps the home below ${level} for the whole outage` : `${p.best.safeHours} safe hours`} (+{p.best.gained} h).
            </span>
          </li>
        )}
        {p.passiveNotEnough && all && (
          <li>
            <strong>Passive upgrades are not enough here.</strong>{" "}
            <span className="text-muted">Even all of them together reach {level} after {all.summary.hoursToDanger} h, so plan for a cooling center or backup cooling.</span>
          </li>
        )}
        <li>
          <strong>Backup:</strong>{" "}
          <span className="text-muted">
            a {p.battery.kWh} kWh battery runs one cool room for {p.battery.coversAll ? `the whole ${T} hours` : `${p.battery.coveredHours} of ${T} hours; about ${p.battery.neededKWh.toFixed(1)} kWh would cover all of it`}.
          </span>
        </li>
      </ul>
    </section>
  );
}
