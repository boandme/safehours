"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useMemo, useState } from "react";
import { CategoryBar, HourChart } from "./HourChart";
import { HOMES } from "@/lib/homes";
import { EVENTS } from "@/lib/weather";
import { cToF } from "@/lib/heatindex";
import { outagePlan, riskWindows } from "@/lib/plan";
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
      <aside id="settings" className="no-print order-last space-y-4 lg:order-none lg:col-span-1">
        <div className="sheet space-y-4">
          <div className="hidden lg:block">
            <label className="label" htmlFor="ev">Heat wave</label>
            <select id="ev" className="field" value={custom ? "custom" : eventKey} onChange={(e) => { if (e.target.value !== "custom") { setCustom(null); setEventKey(e.target.value); } }}>
              {EVENTS.map((e) => <option key={e.key} value={e.key}>{e.city} · {e.label}</option>)}
              {custom && <option value="custom">{custom.name}</option>}
            </select>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer py-1 font-semibold underline underline-offset-4">Use any location and dates</summary>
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
          <div className="hidden lg:block">
            <label className="label" htmlFor="home">Home</label>
            <select id="home" className="field" value={home.key} onChange={(e) => setHome(HOMES.find((h) => h.key === e.target.value)!)}>
              {HOMES.map((h) => <option key={h.key} value={h.key}>{h.name}</option>)}
            </select>
            <p className="mt-1 text-sm text-muted">{home.description}</p>
          </div>
          <div>
            <label className="label" htmlFor="start">Power fails at <span className="normal-case tabular">{label(weather[safeStart].t)}</span></label>
            <input id="start" type="range" min={0} max={maxStart} value={safeStart} onChange={(e) => setStart(Number(e.target.value))} className="w-full accent-[#1a1f2b]" />
          </div>
          <div>
            <label className="label" htmlFor="dur">Outage length <span className="normal-case tabular">{Math.min(dur, weather.length - safeStart)} h</span></label>
            <input id="dur" type="range" min={6} max={Math.max(6, weather.length - safeStart)} step={6} value={Math.min(dur, weather.length - safeStart)} onChange={(e) => setDur(Number(e.target.value))} className="w-full accent-[#1a1f2b]" />
          </div>
          <fieldset>
            <legend className="label">Who lives here?</legend>
            <div className="space-y-2">
              <label className="flex items-start gap-2"><input type="radio" name="occ" className="mt-1" checked={threshold === 103} onChange={() => setThreshold(103)} />Healthy adults: count hours until heat index Danger (103°F)</label>
              <label className="flex items-start gap-2"><input type="radio" name="occ" className="mt-1" checked={threshold === 90} onChange={() => setThreshold(90)} />Older adult, infant or someone medically vulnerable: count until Extreme caution (90°F)</label>
            </div>
          </fieldset>
          <div className="flex gap-2" role="group" aria-label="Units">
            {(["F", "C"] as const).map((u) => <button key={u} className={`btn flex-1 ${unit === u ? "btn-primary" : "btn-ghost"}`} aria-pressed={unit === u} onClick={() => setUnit(u)}>°{u}</button>)}
          </div>
        </div>
        <details className="sheet">
          <summary className="cursor-pointer py-1 font-semibold underline underline-offset-4">Edit the home&apos;s physics</summary>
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

      <div className="space-y-10 lg:col-span-3">
        <div className="no-print grid gap-3 sm:grid-cols-2 lg:hidden">
          <div>
            <label className="label" htmlFor="ev-m">Heat wave</label>
            <select id="ev-m" className="field" value={custom ? "custom" : eventKey} onChange={(e) => { if (e.target.value !== "custom") { setCustom(null); setEventKey(e.target.value); } }}>
              {EVENTS.map((e) => <option key={e.key} value={e.key}>{e.city} · {e.label}</option>)}
              {custom && <option value="custom">{custom.name}</option>}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="home-m">Home</label>
            <select id="home-m" className="field" value={home.key} onChange={(e) => setHome(HOMES.find((h) => h.key === e.target.value)!)}>
              {HOMES.map((h) => <option key={h.key} value={h.key}>{h.name}</option>)}
            </select>
          </div>
          <p className="text-muted sm:col-span-2"><a className="link" href="#settings">Power cut time, who lives here and more settings</a> are below the charts.</p>
        </div>
        {err && <div role="alert" className="border-2 border-heat bg-heat-soft px-4 py-3 text-heat">{err}</div>}
        {res && (
          <>
            <PlanCard res={res} threshold={threshold} deg={deg} unit={unit} place={custom ? custom.name : `${ev?.city}, ${ev?.label}`} />
            <section className="no-print sheet" aria-labelledby="ch-h">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="ch-h" className="text-xl">{custom ? custom.name : `${ev?.city} · ${ev?.label}`} · {res.home.name}</h2>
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
            <div className="no-print grid gap-10 lg:grid-cols-5">
              <section className="sheet lg:col-span-3" aria-labelledby="up-h">
                <h2 id="up-h" className="text-xl">Which upgrade buys the most safe hours?</h2>
                <ul className="mt-2 divide-y divide-line">
                  {sorted.map((u) => {
                    const h = u.summary.hoursToDanger ?? res.scenario.outageHours;
                    return (
                      <li key={u.key} className="py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium">{u.name}</span>
                          <span className="text-sm tabular"><strong>{fmtH(u.summary.hoursToDanger, res.scenario.outageHours)}</strong> · peak {deg(u.summary.peakInC)}</span>
                        </div>
                        <div className="mt-1.5 h-2 bg-paper" aria-hidden="true">
                          <div className={`h-2 ${u.key === "none" ? "bg-ink/40" : "bg-sage"}`} style={{ width: `${(h / res.scenario.outageHours) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-sm text-muted">{u.detail}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section className="sheet space-y-3 lg:col-span-2" aria-labelledby="cr-h">
                <h2 id="cr-h" className="text-xl">Battery-powered cool room</h2>
                <p className="text-muted">
                  A small air conditioner keeps one {res.coolRoom.roomArea} m² room at 25°C (77°F), running on a home battery.
                </p>
                <div>
                  <label className="label" htmlFor="bat">Battery size <span className="normal-case tabular">{battery} kWh</span></label>
                  <input id="bat" type="range" min={1} max={30} value={battery} onChange={(e) => setBattery(Number(e.target.value))} className="w-full accent-[#1b6580]" />
                </div>
                <dl className="grid grid-cols-2 border-y border-line tabular">
                  <div className="py-3 pr-3"><dt className="text-muted">Covers</dt><dd className="text-2xl font-extrabold text-sage">{res.coolRoom.coveredHours} h</dd></div>
                  <div className="border-l border-line py-3 pl-3"><dt className="text-muted">Whole outage needs</dt><dd className="text-2xl font-extrabold">{res.coolRoom.neededKWh.toFixed(1)} kWh</dd></div>
                </dl>
                <p className="text-sm text-muted">Average draw {Math.round(res.coolRoom.avgW)} W (AC efficiency COP 2.8). Batteries also need to run a fridge and phones; plan extra.</p>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const clock = (t: string) =>
  new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10))).toLocaleString("en-US", { weekday: "short", hour: "numeric", timeZone: "UTC" });
const listTimes = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** The hour before a timestamp, as a timestamp. */
const before = (t: string) => {
  const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10)) - 3600000);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCHours()).padStart(2, "0")}`;
};
/** End of an inclusive hour window: the hour after the last one. */
const after = (t: string) => {
  const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10)) + 3600000);
  return d.toLocaleString("en-US", { weekday: "short", hour: "numeric", timeZone: "UTC" });
};

function PlanCard({ res, threshold, deg, unit, place }: { res: Res; threshold: 103 | 90; deg: (c: number) => string; unit: "F" | "C"; place: string }) {
  const p = outagePlan(res);
  const T = res.scenario.outageHours;
  const level = threshold === 103 ? "Danger" : "Extreme caution";
  const all = res.upgrades.find((u) => u.key === "all");
  const windows = riskWindows(res.hours, res.scenario.outageStartHour, T, threshold);
  const atRisk = windows.reduce((s, w) => s + w.hours, 0);
  const hi = (f: number) => (unit === "F" ? `${Math.round(f)}°F` : `${(((f - 32) * 5) / 9).toFixed(1)}°C`);
  const outStart = res.hours[res.scenario.outageStartHour]?.t;
  return (
    <section aria-labelledby="plan-h" className="sheet">
      <div className="print-only mb-4">
        <p className="text-2xl font-extrabold">Heat outage plan</p>
        <p>{place} · {res.home.name} · power fails {outStart ? label(outStart) : ""} for {T} hours</p>
        <p>Counting hours until the indoor heat index reaches {threshold === 103 ? "Danger (103°F), the setting for healthy adults" : "Extreme caution (90°F), the setting for older adults, infants and anyone medically vulnerable"}.</p>
      </div>
      <h2 id="plan-h" className="sr-only">Your plan for this outage</h2>
      {p.deadline ? (
        <p className="text-3xl font-extrabold leading-tight sm:text-4xl">
          Be somewhere cool by <span className="text-heat">{label(p.deadline)}</span>
        </p>
      ) : (
        <p className="text-3xl font-extrabold leading-tight text-sage sm:text-4xl">This home stays below {level} for the whole {T}-hour outage</p>
      )}
      <p className="mt-2 max-w-3xl">
        {p.deadline
          ? `That is ${p.safeHours} ${p.safeHours === 1 ? "hour" : "hours"} after the power fails, when the indoor heat index first reaches ${level}. Times are local standard time, as in the weather data.`
          : `The indoor heat index peaks at ${hi(res.summary.peakHiF)}.`}
        {threshold === 103 && " For an older adult, an infant or someone medically vulnerable, choose the second option under “Who lives here?”"}
      </p>

      <dl className="mt-6 divide-y divide-line border-y border-line">
        {windows.length > 0 && (
          <div className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-6">
            <dt className="font-bold">{threshold === 103 ? "Dangerous hours indoors" : "Hours at Extreme caution or worse"}</dt>
            <dd>
              <ul className="space-y-0.5 tabular">
                {windows.slice(0, 6).map((w) => (
                  <li key={w.from}>
                    {clock(w.from)} to {after(w.to)} <span className="text-muted">({w.hours} h, up to {hi(w.peakHiF)})</span>
                  </li>
                ))}
                {windows.length > 6 && <li className="text-muted">and {windows.length - 6} more stretches</li>}
              </ul>
              <p className="mt-2">
                <span className="font-bold">If someone checks in:</span> come by before each stretch starts, at{" "}
                {listTimes(windows.slice(0, 6).map((w) => clock(before(w.from))))}, to move them somewhere cool or switch on backup cooling.
              </p>
              <p className="mt-1 text-muted">
                {atRisk} of the {T} outage hours are at {level} or worse. Hottest indoors {deg(res.summary.peakInC)}, heat index {hi(res.summary.peakHiF)}.
              </p>
            </dd>
          </div>
        )}
        {p.best && (
          <div className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-6">
            <dt className="font-bold">Biggest single fix</dt>
            <dd>
              {p.best.name}: {p.best.safeHours === null ? `keeps the home below ${level} for the whole outage` : `${p.best.safeHours} safe hours`}{" "}
              <span className="font-semibold text-sage">(+{p.best.gained} h)</span>
            </dd>
          </div>
        )}
        {p.passiveNotEnough && all && (
          <div className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-6">
            <dt className="font-bold">Upgrades alone</dt>
            <dd>Not enough here. Even all of them together reach {level} after {all.summary.hoursToDanger} h, so plan for a cooling center or backup cooling.</dd>
          </div>
        )}
        <div className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-6">
          <dt className="font-bold">Finding a cooling center</dt>
          <dd>
            Call 2-1-1, the free local help line in most of the US (<a className="underline" href="https://www.211.org/">211.org</a>), and
            ask for the nearest cooling center and its hours. Do this before the power fails, while your phone is charged.
          </dd>
        </div>
        <div className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-6">
          <dt className="font-bold">Backup power</dt>
          <dd>
            A {p.battery.kWh} kWh battery runs one cool room for{" "}
            {p.battery.coversAll ? `the whole ${T} hours.` : `${p.battery.coveredHours} of ${T} hours; about ${p.battery.neededKWh.toFixed(1)} kWh would cover all of it.`}
          </dd>
        </div>
      </dl>

      <div className="print-only mt-6">
        <p className="font-bold">Fill in before the heat wave</p>
        <dl className="mt-2 space-y-4">
          {["Nearest cooling center and its hours", "How I will get there", "Who checks on me, and when", "Their phone number"].map((x) => (
            <div key={x} className="grid grid-cols-[16rem_1fr] items-end gap-4">
              <dt>{x}</dt>
              <dd className="h-6 border-b border-ink" />
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm">
          From SafeHours, a simplified building model on real weather. It doesn&apos;t predict conditions in any specific home. In a heat
          emergency, follow local health guidance, and call 911 for signs of heat stroke.
        </p>
      </div>

      <div className="no-print mt-4 flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={() => window.print()}>Print this plan</button>
        <span className="text-muted">One page for the fridge door, with space to write in your nearest cooling center and who checks on you.</span>
      </div>
    </section>
  );
}
