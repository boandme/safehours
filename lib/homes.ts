import type { Home } from "./types";

/**
 * Illustrative archetypes. Values are typical engineering magnitudes chosen for teaching and comparison,
 * not measurements of real buildings; every one is editable in the app.
 */
export const HOMES: Home[] = [
  {
    key: "older-house",
    name: "1960s single-storey house",
    description: "Wood frame, little wall insulation, thin attic insulation, single-pane windows, dark shingles.",
    floorArea: 130, height: 2.5, wallArea: 105, uWall: 1.1, roofArea: 130, roofType: "attic", uRoof: 0.8, roofAbsorptance: 0.85,
    windowArea: 18, uWindow: 5.0, shgc: 0.7, ach: 0.8, massPerFloor: 60, internalGainW: 150,
  },
  {
    key: "newer-house",
    name: "2000s code-built house",
    description: "Insulated walls and attic, double-pane low-e windows, tighter envelope.",
    floorArea: 170, height: 2.6, wallArea: 125, uWall: 0.45, roofArea: 170, roofType: "attic", uRoof: 0.2, roofAbsorptance: 0.8,
    windowArea: 24, uWindow: 2.6, shgc: 0.35, ach: 0.35, massPerFloor: 60, internalGainW: 150,
  },
  {
    key: "top-apartment",
    name: "Top-floor apartment",
    description: "Masonry building, flat roof directly above, two exterior walls, older windows.",
    floorArea: 75, height: 2.6, wallArea: 40, uWall: 1.0, roofArea: 75, roofType: "flat", uRoof: 0.6, roofAbsorptance: 0.8,
    windowArea: 10, uWindow: 4.5, shgc: 0.6, ach: 0.5, massPerFloor: 150, internalGainW: 120,
  },
  {
    key: "manufactured",
    name: "Older manufactured home",
    description: "Light frame, thin walls and roof, little thermal mass, leaky envelope.",
    floorArea: 90, height: 2.3, wallArea: 85, uWall: 0.9, roofArea: 90, roofType: "flat", uRoof: 0.7, roofAbsorptance: 0.6,
    windowArea: 11, uWindow: 5.0, shgc: 0.7, ach: 1.0, massPerFloor: 30, internalGainW: 120,
  },
];

export interface Upgrade {
  key: string;
  name: string;
  detail: string;
  apply: (h: Home) => Home;
  nightVent?: boolean;
}

export const UPGRADES: Upgrade[] = [
  { key: "none", name: "As built", detail: "No changes.", apply: (h) => h },
  { key: "cool-roof", name: "Cool roof", detail: "Reflective roof coating: solar absorptance 0.25.", apply: (h) => ({ ...h, roofAbsorptance: 0.25 }) },
  { key: "attic", name: "Attic insulation", detail: "Ceiling U-value cut to 0.15 W/m²K.", apply: (h) => ({ ...h, uRoof: Math.min(h.uRoof, 0.15) }) },
  { key: "shade", name: "Window shading", detail: "Exterior shades or film halve solar heat gain through glass.", apply: (h) => ({ ...h, shgc: h.shgc * 0.5 }) },
  { key: "night", name: "Night ventilation", detail: "Open windows at night when it is cooler outside (adds 5 air changes/hour).", apply: (h) => h, nightVent: true },
  {
    key: "all",
    name: "All passive measures",
    detail: "Cool roof, attic insulation, shading and night ventilation together.",
    apply: (h) => ({ ...h, roofAbsorptance: 0.25, uRoof: Math.min(h.uRoof, 0.15), shgc: h.shgc * 0.5 }),
    nightVent: true,
  },
];
