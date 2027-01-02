/**
 * Settings of the 3D view (M2.7) and the sun they put in the sky: projection, style, whether
 * the sun shines and when (month and solar hour), at the project's latitude and north.
 * Interface state, not model data: saved views and the sun of a view come with M3.
 */
import {
  DEFAULT_LATITUDE,
  DOOR,
  type ElementId,
  type LevelId,
  type Model,
  type Phase,
  type SCENE_STYLES,
  type SCENE_WEATHERS,
  type SceneCut,
  type Vec3,
} from "@grafita/core";
import { sunDirection, sunPosition } from "@grafita/geometry";
import type { MaquetteKind, SolidFilter } from "@grafita/views";

export type Projection = "perspective" | "orthographic";
type SavedStyle = (typeof SCENE_STYLES)[number];
/** The styles the view offers; wireframe left in M10.14 and stays only in files saved with it. */
export type Style3d = Exclude<SavedStyle, "wireframe">;

/** The style a saved view opens in: an old wireframe view opens in the default grey. */
export const shownStyle = (saved: SavedStyle): Style3d => (saved === "wireframe" ? "grey" : saved);
export type Weather = (typeof SCENE_WEATHERS)[number];

export interface View3dSettings {
  readonly projection: Projection;
  readonly style: Style3d;
  readonly sun: boolean;
  /** 1 to 12. */
  readonly month: number;
  /** Solar hour, 0 to 24 (night when the sun is down, M7.5). */
  readonly hour: number;
  /** The cut plane (M5C.6); none shows the whole model. */
  readonly cut?: SceneCut | undefined;
  /** Pavimentos explodidos (M5C.10): the gap added between levels; none keeps them together. */
  readonly explode?: number | undefined;
  /** Lines joining the exploded levels (M10.28); the style decides when absent. */
  readonly links?: boolean | undefined;
  /** Pavimento isolado (M10.20): only this level, without its lid. */
  readonly level?: LevelId | undefined;
  /** Weather, wind (0 to 1) and exposure compensation (stops) of the realistic view (M7.6). */
  readonly weather?: Weather | undefined;
  readonly wind?: number | undefined;
  readonly exposure?: number | undefined;
  /** Every lamp's strength at once, 1 as each is set (M11.6). */
  readonly lamps?: number | undefined;
  /** The water stands still (M11.13). */
  readonly stillWater?: boolean | undefined;
  /** Vertical angle of view in degrees; the maquette camera's is long (M10.16). */
  readonly lens?: number | undefined;
}

export const INITIAL_VIEW3D: View3dSettings = {
  projection: "perspective",
  style: "grey",
  sun: true,
  month: 6,
  hour: 10,
};

/** The maquette camera's angle of view: about an 85 mm lens (M10.16). */
export const MAQUETTE_LENS = 16;

/** Which maquette a style is; none for the others. */
export const maquetteKind = (style: Style3d): MaquetteKind | undefined => {
  if (style === "model-paper") return "paper";
  return style === "model-wood" ? "wood" : undefined;
};

/**
 * The live view draws what it does better: the realistic style and the paper maquette, which it
 * cannot cut nor draw in axonometric (M10.16).
 */
export const liveStyle = ({ style, cut, projection }: View3dSettings): boolean =>
  style === "realistic" ||
  (style === "model-paper" && cut === undefined && projection === "perspective");

/** The gap between exploded levels (M5C.10), in millimetres. */
export const EXPLODE_GAP = 6000;

/**
 * Which solids the view shows: every level (exploded or not), or the isolated one alone and
 * open. A level deleted since the view was saved isolates nothing.
 */
export const shownFilter = (
  model: Model,
  { level, explode }: Pick<View3dSettings, "level" | "explode">,
  phases: ReadonlySet<Phase> | undefined,
): SolidFilter =>
  level !== undefined && model.levels.has(level)
    ? { phases, levels: new Set([level]), open: true }
    : { phases, explode };

/** Whether exploded levels are joined by lines: asked for, or on by default in Monocromático. */
export const linksShown = ({
  explode,
  links,
  style,
}: Pick<View3dSettings, "explode" | "links" | "style">): boolean =>
  explode !== undefined && (links ?? style === "monochrome");

/** Day of the year in the middle of `month` (1 to 12). */
export const midMonthDay = (month: number): number => Math.round((month - 0.5) * (365 / 12));

const skyDirection = (model: Model, settings: View3dSettings): Vec3 => {
  const latitude = model.project.latitude ?? DEFAULT_LATITUDE;
  const position = sunPosition(latitude, { day: midMonthDay(settings.month), hour: settings.hour });
  return sunDirection(position, model.project.north ?? 0);
};

/** The sun this far under the horizon: the sky still lit, the lamps already on (M11.8). */
const DUSK_HEIGHT = -Math.sin((3 * Math.PI) / 180);

/** The hour of the month's late dusk where the project is, for the "fim de tarde" button. */
export const duskHour = (model: Model, settings: View3dSettings): number => {
  let [early, late] = [12, 24];
  for (let i = 0; i < 20; i += 1) {
    const hour = (early + late) / 2;
    if (skyDirection(model, { ...settings, hour }).z > DUSK_HEIGHT) early = hour;
    else late = hour;
  }
  return Math.round(late * 100) / 100;
};

/** Unit vector towards the sun, or undefined when the sun is off or below the horizon. */
export const sunVector = (model: Model, settings: View3dSettings): Vec3 | undefined => {
  if (!settings.sun) return undefined;
  const direction = skyDirection(model, settings);
  return direction.z > 0 ? direction : undefined;
};

/** A mid-morning sun from the north-east of the sky, for a realistic view with shadows off. */
const SOFT_SUN: Vec3 = { x: -0.5, y: -0.62, z: 0.6 };

/**
 * The realistic view's day, night and weather (M7.5, M7.6): the sun wherever it is, below the
 * horizon at night; with shadows off, a fixed morning sun.
 */
export const environmentInput = (
  model: Model,
  settings: View3dSettings,
): { sun: Vec3; weather: Weather; wind: number } => ({
  sun: settings.sun ? skyDirection(model, settings) : SOFT_SUN,
  weather: settings.weather ?? "clear",
  wind: settings.wind ?? 0,
});

/** The elements a walk passes through (M7.1): door leaves, open or not. */
export const passableOf = (model: Model): ReadonlySet<ElementId> =>
  new Set([...model.elements.values()].filter((e) => e.kind === DOOR).map((e) => e.id));
