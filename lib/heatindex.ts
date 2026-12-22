/** NWS heat index (Rothfusz regression with Steadman-consistent simple formula and NWS adjustments). Inputs in deg F and %. */
export function heatIndexF(T: number, RH: number): number {
  const simple = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + RH * 0.094);
  if ((simple + T) / 2 < 80) return (simple + T) / 2;
  let hi =
    -42.379 + 2.04901523 * T + 10.14333127 * RH - 0.22475541 * T * RH - 0.00683783 * T * T - 0.05481717 * RH * RH +
    0.00122874 * T * T * RH + 0.00085282 * T * RH * RH - 0.00000199 * T * T * RH * RH;
  if (RH < 13 && T >= 80 && T <= 112) hi -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  else if (RH > 85 && T >= 80 && T <= 87) hi += ((RH - 85) / 10) * ((87 - T) / 5);
  return hi;
}

export const cToF = (c: number) => (c * 9) / 5 + 32;
export const fToC = (f: number) => ((f - 32) * 5) / 9;

/** NWS heat index categories (deg F). */
export const CATEGORIES = [
  { key: "none", label: "Below caution", min: -Infinity, color: "#e8f1f5" },
  { key: "caution", label: "Caution", min: 80, color: "#fde68a" },
  { key: "extreme-caution", label: "Extreme caution", min: 90, color: "#fbbf24" },
  { key: "danger", label: "Danger", min: 103, color: "#ea580c" },
  { key: "extreme-danger", label: "Extreme danger", min: 125, color: "#b91c1c" },
] as const;

export function category(hiF: number) {
  let c: (typeof CATEGORIES)[number] = CATEGORIES[0];
  for (const k of CATEGORIES) if (hiF >= k.min) c = k;
  return c;
}

/** Saturation vapour pressure (kPa) over water, Magnus-Tetens form. */
export function satVP(tC: number): number {
  return 0.61094 * Math.exp((17.625 * tC) / (tC + 243.04));
}
/** Humidity ratio (kg water / kg dry air) at sea-level pressure. */
export function humidityRatio(tC: number, rh: number, pKPa = 101.325): number {
  const pv = (rh / 100) * satVP(tC);
  return (0.622 * pv) / (pKPa - pv);
}
export function rhFromRatio(tC: number, w: number, pKPa = 101.325): number {
  const pv = (w * pKPa) / (0.622 + w);
  return Math.min(100, Math.max(1, (100 * pv) / satVP(tC)));
}
