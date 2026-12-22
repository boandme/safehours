export interface WeatherHour {
  /** local standard time label YYYYMMDDHH */
  t: string;
  tC: number;
  rh: number;
  /** global horizontal irradiance W/m2 */
  ghi: number;
  wind: number;
}

export interface Home {
  key: string;
  name: string;
  description: string;
  floorArea: number; // m2
  height: number; // m
  wallArea: number; // exposed opaque wall m2
  uWall: number; // W/m2K
  roofArea: number; // m2 exposed roof/ceiling (0 = no roof exposure)
  /** attic: ceiling under a ventilated attic; flat: roof directly above the room */
  roofType: "attic" | "flat";
  uRoof: number; // W/m2K
  roofAbsorptance: number; // 0..1
  windowArea: number; // m2
  uWindow: number;
  shgc: number;
  ach: number; // infiltration air changes per hour
  massPerFloor: number; // kJ/(m2 K) effective thermal mass
  internalGainW: number; // during outage (people, minimal appliances)
}

export interface Scenario {
  setpointC: number;
  outageStartHour: number; // index into weather hours
  outageHours: number;
  nightVent: boolean;
  nightAch: number;
  /** heat index (deg F) that ends the 'safe hours' count; 103 = NWS Danger, 90 = Extreme caution */
  thresholdF?: number;
}

export interface SimHour {
  t: string;
  outC: number;
  outRh: number;
  inC: number;
  inRh: number;
  hiF: number;
  powerOn: boolean;
  coolingW: number;
}

export interface SimSummary {
  hoursToDanger: number | null;
  hoursToExtremeCaution: number | null;
  peakInC: number;
  peakHiF: number;
  hoursByCategory: Record<string, number>;
  avgCoolingKW: number;
}
