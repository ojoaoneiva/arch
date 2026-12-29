/// <reference lib="dom" />
/**
 * Daylight from photographed skies (M9, ADR-064). The physical sky (realistic-scene.ts) gives a
 * coherent sky to look at and the sun's direction, colour and shadows, but blurred into an
 * environment map it lights the scene from an empty, dark lower half: plants and walls get no
 * light bounced from the ground. A photographed sky (HDRI) carries that: blue from above, warm
 * green from a lawn below, the soft gradient of a real day. So by day, in clear weather, the
 * environment light comes from one of the bundled skies (@grafita/content, DAYLIGHT_SKIES):
 *
 * - its sun is cut out (every texel brighter than `CAP` is clamped), as the scene's own
 *   directional light is the sun and casts its shadows; two suns would light twice;
 * - it is scaled so the mean brightness of its upper half is `LEVEL`, so both skies light
 *   alike and the scene's sky strength (`skyLight`) keeps its meaning;
 * - low sun takes the sunrise sky, high sun the noon one; night and overcast keep the
 *   physical sky.
 *
 * The files are read once (three's EXR reader, plain JavaScript) and kept.
 */
import { type DataTexture, EquirectangularReflectionMapping, FloatType } from "three";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { DAYLIGHT_SKIES, type DaylightSky } from "@grafita/content";
import type { Environment } from "../../environment/environment.ts";

const CAP = 6;
const LEVEL = 1;
const LOADED = new Map<string, DataTexture>();
let loading: Promise<void> | undefined;

/** Mean luminance of the upper half (rows are stored top first: the sky). */
const skyMean = (data: Float32Array, texels: number): number => {
  let sum = 0;
  for (let t = 0; t < texels; t += 1) {
    const i = t * 4;
    sum += 0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0);
  }
  return sum / Math.max(1, texels);
};

/** Clamps the sun out and scales the sky to `LEVEL` (upper half's mean luminance). */
const levelled = (texture: DataTexture): DataTexture => {
  const { data, width, height } = texture.image as {
    data: Float32Array;
    width: number;
    height: number;
  };
  for (let i = 0; i < data.length; i += 1) if (i % 4 !== 3) data[i] = Math.min(data[i] ?? 0, CAP);
  const gain = LEVEL / Math.max(1e-4, skyMean(data, (width * height) / 2));
  for (let i = 0; i < data.length; i += 1) if (i % 4 !== 3) data[i] = (data[i] ?? 0) * gain;
  return Object.assign(texture, { mapping: EquirectangularReflectionMapping, needsUpdate: true });
};

const read = async (sky: DaylightSky): Promise<void> => {
  const texture = await new EXRLoader().setDataType(FloatType).loadAsync(sky.file);
  LOADED.set(sky.id, levelled(texture));
};

/** Reads the skies once; settles either way (a missing sky leaves the physical one). */
export const loadDaylight = (): Promise<void> => {
  loading ??= Promise.all(DAYLIGHT_SKIES.map((s) => read(s).catch(() => undefined))).then(
    () => undefined,
  );
  return loading;
};

/** The sky that lights this environment, if it is day, clear and the sky is loaded. */
export const daylightFor = (env: Environment): DataTexture | undefined => {
  if (env.skySun.z < 0.05 || env.cloudCoverage > 0.6) return undefined;
  const sun = env.skySun.z < 0.42 ? "low" : "high";
  const sky = DAYLIGHT_SKIES.find((s) => s.sun === sun);
  return sky === undefined ? undefined : LOADED.get(sky.id);
};
