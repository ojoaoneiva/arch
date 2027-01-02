/**
 * The light of each luminaire symbol before it is edited (M11.6, ADR-081): what the common lamp
 * of its kind gives. A device keeps only what it changes (core's LightPatch).
 */
import { patchedLight, type DeviceProps, type Light } from "@grafita/core";

const SPOT: Light = {
  shape: "spot",
  beam: 36,
  softness: 0.5,
  lumens: 500,
  kelvin: 2700,
  tilt: 0,
  range: 8000,
  switch: "auto",
  shadow: true,
};
/** Every way, no shadow: a point light's shadow is six pictures of the scene. */
const POINT: Light = { ...SPOT, shape: "point", softness: 1, range: 7000, shadow: false };
const LINE: Light = { ...POINT, shape: "line", beam: 120, range: 5000 };

const PRESETS: Readonly<Record<string, Light>> = {
  "spot-square": SPOT,
  "spot-round": SPOT,
  "spot-adjustable": { ...SPOT, beam: 24, lumens: 600, tilt: 30 },
  "spot-free": { ...SPOT, beam: 40, lumens: 800, tilt: 45, range: 12_000 },
  "garden-spike": { ...SPOT, beam: 30, lumens: 450, tilt: 155, range: 10_000 },
  "pool-light": { ...SPOT, beam: 110, softness: 1, lumens: 1200, kelvin: 4500, tilt: 90 },
  "panel-light": { ...SPOT, beam: 120, softness: 1, lumens: 1500, kelvin: 3000 },
  pendant: { ...POINT, lumens: 600 },
  supply: { ...POINT, lumens: 600 },
  sconce: { ...POINT, lumens: 400, range: 5000 },
  "table-lamp": { ...POINT, lumens: 400, range: 5000 },
  bollard: { ...POINT, lumens: 250, range: 4000 },
  "led-strip": { ...LINE, lumens: 500 },
  profile: { ...LINE, lumens: 1200, kelvin: 3000 },
  track: { ...LINE, lumens: 1000, beam: 90, kelvin: 3000 },
};

/** A symbol's own light; an unknown one's is the ceiling point's. */
export const presetLight = (symbol: string): Light => PRESETS[symbol] ?? POINT;

export const lightOf = ({ symbol, light }: DeviceProps): Light =>
  patchedLight(presetLight(symbol), light);

/** The symbols with a light, in the order they are offered. */
export const LIGHT_SYMBOLS = Object.keys(PRESETS);
