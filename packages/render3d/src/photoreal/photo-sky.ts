/**
 * The sky of the photorealistic render as a picture all around (M11.17): the path tracer
 * follows light to a picture, not to a shader. By day, in clear weather, a photographed sky
 * takes its place (daylight.ts); this one is the plain day, the dusk and the night, with the
 * colours the live views use (evening-colors.ts).
 */
import {
  DUSK_BAND,
  DUSK_HIGH,
  DUSK_MIDDLE,
  NIGHT_HORIZON,
  NIGHT_ZENITH,
  type LinearRgb,
} from "../environment/evening-colors.ts";
import type { Environment } from "../environment/environment.ts";

const DAY_ZENITH: LinearRgb = [0.22, 0.42, 0.78];
const DAY_HORIZON: LinearRgb = [0.78, 0.82, 0.86];
/** Under the horizon, where a lawn or a street would be. */
const GROUND_SHARE = 0.35;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (from: number, to: number, v: number): number => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a: LinearRgb, b: LinearRgb, t: number): LinearRgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const scaled = (a: LinearRgb, k: number): LinearRgb => [a[0] * k, a[1] * k, a[2] * k];

type Look = Pick<Environment, "dusk" | "skyGlow" | "night" | "skySun">;

/** The sky's colour (linear) towards a unit vector of the scene (Y up). */
export const skyColor = (env: Look, [x, y, z]: LinearRgb): LinearRgb => {
  const up = Math.max(0, y);
  const day = scaled(mix(DAY_HORIZON, DAY_ZENITH, Math.sqrt(up)), 1 - env.night);
  const night = scaled(mix(NIGHT_HORIZON, NIGHT_ZENITH, Math.sqrt(up)), env.skyGlow);
  const plain: LinearRgb = [day[0] + night[0], day[1] + night[1], day[2] + night[2]];
  // The sun in the scene's axes: north (+y in the model) is -z.
  const [sx, sz] = [env.skySun.x, -env.skySun.y];
  const flat = Math.hypot(x, z) * Math.hypot(sx, sz) || 1;
  const towards = ((x * sx + z * sz) / flat) * 0.5 + 0.5;
  const air = mix(DUSK_MIDDLE, DUSK_HIGH, smooth(0.08, 0.75, up));
  const band = (1 - smooth(0, 0.24, up)) * (towards * 0.75 + 0.25);
  const sky = mix(plain, mix(air, DUSK_BAND, band), env.dusk);
  return y < 0 ? scaled(sky, GROUND_SHARE) : sky;
};

/** The whole sky as an equirectangular picture, RGBA floats, the lowest row first. */
export const skyPicture = (env: Look, width: number): Float32Array<ArrayBuffer> => {
  const height = width / 2;
  const out = new Float32Array(width * height * 4);
  for (let row = 0; row < height; row += 1) {
    const rise = ((row + 0.5) / height - 0.5) * Math.PI;
    for (let col = 0; col < width; col += 1) {
      const turn = ((col + 0.5) / width - 0.5) * 2 * Math.PI;
      const flat = Math.cos(rise);
      const towards = [flat * Math.cos(turn), Math.sin(rise), flat * Math.sin(turn)] as const;
      out.set([...skyColor(env, towards), 1], (row * width + col) * 4);
    }
  }
  return out;
};
