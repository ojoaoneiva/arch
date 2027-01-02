/**
 * Day, night and weather as numbers (M7.5, M7.6): from the sun's direction, the weather and the
 * wind, everything the realistic scene needs to light itself (sun, sky, clouds, fog, rain,
 * wetness, artificial light). Pure, so it is tested without a GPU, and blendable, so a change of
 * hour or weather eases in over a second instead of jumping.
 *
 * Notes:
 * - The sun's height decides the time of day. Above about 6° it is day; between +6° and −6° is
 *   twilight (civil twilight ends at −6°); below, night. The sun turns warm and weak near the
 *   horizon because its light crosses more air (more scattering of blue).
 * - At night the directional light becomes a faint, cold moonlight from the other side of the
 *   sky, the sky keeps a deep blue glow that lights the model from all around (at full
 *   strength, as it is dim by itself), the eye "adapts" (higher exposure) and the model's
 *   luminaires switch on.
 * - Weather changes the light, not only the picture: clouds take the sun's strength and harden
 *   or soften its shadow, the sky light takes over under overcast, fog closes the distance and
 *   rain wets surfaces (darker and glossier, so they mirror the sky).
 */
import { SCENE_WEATHERS, vec3, type Vec3 } from "@grafita/core";

export const WEATHERS = SCENE_WEATHERS;
export type Weather = (typeof WEATHERS)[number];

export interface EnvironmentInput {
  /** Unit vector towards the sun, model space (Z up); below the horizon at night. */
  readonly sun: Vec3;
  readonly weather: Weather;
  /** 0 (calm) to 1 (strong). */
  readonly wind: number;
}

export type Rgb = readonly [number, number, number];

export interface Environment {
  /** Towards the light that casts shadows: the sun by day, the moon by night. */
  readonly lightDirection: Vec3;
  readonly lightIntensity: number;
  readonly lightColor: Rgb;
  /** Shadow blur radius (texels of the shadow map). */
  readonly shadowSoftness: number;
  /** The sun for the sky shader (it darkens the sky by itself below the horizon). */
  readonly skySun: Vec3;
  readonly rayleigh: number;
  readonly mie: number;
  readonly cloudCoverage: number;
  readonly cloudDensity: number;
  /** Strength of the sky's light on surfaces. */
  readonly skyLight: number;
  /**
   * The glow of the sky once the sun has set (night-sky.ts): 0 by day, 1 at night and up to 3
   * at civil twilight, when the sky is still bright though the sun is gone.
   */
  readonly skyGlow: number;
  /** How much of the sky is the end of a sunset (night-sky.ts), 0 to 1 (M11.8). */
  readonly dusk: number;
  readonly exposure: number;
  /** Metres. */
  readonly fogNear: number;
  readonly fogFar: number;
  readonly fogColor: Rgb;
  /** 0 to 1. */
  readonly rain: number;
  readonly wetness: number;
  readonly wind: number;
  /** How much the artificial lights are on, 0 to 1. */
  readonly night: number;
}

interface WeatherLook {
  readonly sun: number;
  readonly softness: number;
  readonly clouds: readonly [number, number];
  readonly sky: number;
  readonly fog: readonly [number, number];
  readonly fogColor: Rgb;
  readonly mie: number;
  readonly rain: number;
  readonly wetness: number;
}

const HAZE: Rgb = [0.827, 0.867, 0.902];
const GREY: Rgb = [0.72, 0.745, 0.77];
/** The night sky's colour at the horizon (night-sky.ts), so the distance fades into it. */
const NIGHT_FOG: Rgb = [0.035, 0.045, 0.085];
/** And at dusk: the violet grey over the horizon. */
const DUSK_FOG: Rgb = [0.115, 0.115, 0.15];
/** The garden under a dusk sky is dark, and the lamps tell. */
const DUSK_LIGHT = 0.55;

const WEATHER_LOOKS: Readonly<Record<Weather, WeatherLook>> = {
  clear: {
    sun: 1,
    softness: 2,
    clouds: [0.12, 0.3],
    sky: 0.4,
    fog: [250, 980],
    fogColor: HAZE,
    mie: 0.004,
    rain: 0,
    wetness: 0,
  },
  "partly-cloudy": {
    sun: 0.8,
    softness: 3,
    clouds: [0.5, 0.55],
    sky: 0.45,
    fog: [220, 900],
    fogColor: HAZE,
    mie: 0.005,
    rain: 0,
    wetness: 0,
  },
  overcast: {
    sun: 0.12,
    softness: 10,
    clouds: [0.95, 0.9],
    sky: 0.75,
    fog: [120, 650],
    fogColor: GREY,
    mie: 0.008,
    rain: 0,
    wetness: 0,
  },
  fog: {
    sun: 0.2,
    softness: 8,
    clouds: [0.8, 0.7],
    sky: 0.65,
    fog: [4, 70],
    fogColor: GREY,
    mie: 0.03,
    rain: 0,
    wetness: 0.25,
  },
  rain: {
    sun: 0.08,
    softness: 10,
    clouds: [1, 1],
    sky: 0.6,
    fog: [30, 320],
    fogColor: GREY,
    mie: 0.01,
    rain: 1,
    wetness: 1,
  },
};

const SUN_LOW: Rgb = [1, 0.706, 0.431];
const SUN_HIGH: Rgb = [1, 0.953, 0.886];
const MOON: Rgb = [0.62, 0.71, 0.85];

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return vec3(v.x / length, v.y / length, v.z / length);
};

/** sin(6°): the end of civil twilight, below and above the horizon. */
const TWILIGHT = 0.1;

/**
 * The sky's glow from the sun's height: none while the physical sky is lit, full once the sun
 * is under, brightest (×3) with the sun about 2° under the horizon (the "blue hour").
 */
export const skyGlowOf = (z: number): number => {
  const under = 1 - smoothstep(-0.04, 0.06, z);
  const blueHour = clamp01(1 - Math.abs(z + 0.035) / 0.065);
  return under * (1 + 2 * blueHour);
};

/** The end of a sunset: fullest with the sun 1 to 4° under the horizon. */
export const duskOf = (z: number): number =>
  smoothstep(-0.17, -0.07, z) * (1 - smoothstep(-0.015, 0.05, z));

/** The light that casts shadows: the sun by day, the moon (opposite, kept above) by night. */
const lightOf = (sun: Vec3, day: number, look: WeatherLook) => {
  const height = clamp01(sun.z / 0.7);
  const sunIntensity = (3.5 + 2 * height) * look.sun * smoothstep(-0.02, TWILIGHT, sun.z);
  const moon = normalize(vec3(-sun.x, -sun.y, Math.max(0.35, -sun.z)));
  const moonIntensity = 0.35 * (look.sun * 0.6 + 0.4);
  const useSun = day >= 0.5;
  return {
    lightDirection: useSun ? sun : moon,
    lightIntensity: useSun ? sunIntensity : moonIntensity * (1 - day * 2),
    lightColor: useSun ? mixRgb(SUN_LOW, SUN_HIGH, smoothstep(0, 0.5, sun.z)) : MOON,
  };
};

export const environmentOf = ({ sun, weather, wind }: EnvironmentInput): Environment => {
  const look = WEATHER_LOOKS[weather];
  const s = normalize(sun);
  const day = smoothstep(-TWILIGHT, TWILIGHT, s.z);
  const night = 1 - smoothstep(-TWILIGHT, 0.08, s.z);
  // A covered sky goes from grey to black without colours.
  const dusk = duskOf(s.z) * look.sun ** 0.5;
  return {
    ...lightOf(s, day, look),
    shadowSoftness: look.softness,
    skySun: s,
    rayleigh: mix(0.6, mix(3, 1.6, smoothstep(0.05, 0.4, s.z)), day),
    mie: look.mie,
    cloudCoverage: look.clouds[0],
    cloudDensity: look.clouds[1],
    skyLight: mix(mix(1, look.sky, day), DUSK_LIGHT, dusk),
    skyGlow: skyGlowOf(s.z),
    dusk,
    exposure: mix(2.2, 0.5, day),
    fogNear: look.fog[0],
    fogFar: look.fog[1],
    fogColor: mixRgb(mixRgb(NIGHT_FOG, look.fogColor, day), DUSK_FOG, dusk),
    rain: look.rain,
    wetness: look.wetness,
    wind: clamp01(wind),
    night,
  };
};

const NUMBERS = [
  "lightIntensity",
  "shadowSoftness",
  "rayleigh",
  "mie",
  "cloudCoverage",
  "cloudDensity",
  "skyLight",
  "skyGlow",
  "dusk",
  "exposure",
  "fogNear",
  "fogFar",
  "rain",
  "wetness",
  "wind",
  "night",
] as const;

const mixVec = (a: Vec3, b: Vec3, t: number): Vec3 =>
  normalize(vec3(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t)));

/** Part `t` (0 to 1) of the way from `a` to `b`; directions are blended and renormalized. */
export const blendEnvironment = (a: Environment, b: Environment, t: number): Environment => {
  const numbers = Object.fromEntries(NUMBERS.map((k) => [k, mix(a[k], b[k], t)])) as Pick<
    Environment,
    (typeof NUMBERS)[number]
  >;
  return {
    ...numbers,
    lightDirection: mixVec(a.lightDirection, b.lightDirection, t),
    lightColor: mixRgb(a.lightColor, b.lightColor, t),
    skySun: mixVec(a.skySun, b.skySun, t),
    fogColor: mixRgb(a.fogColor, b.fogColor, t),
  };
};

/** Seconds a change of environment takes to ease in. */
export const ENVIRONMENT_BLEND_SECONDS = 1.2;
