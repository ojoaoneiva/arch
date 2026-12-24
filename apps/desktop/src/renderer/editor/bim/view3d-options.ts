/**
 * Settings of the 3D view (M2.7) and the sun they put in the sky: projection, style, whether
 * the sun shines and when (month and solar hour), at the project's latitude and north.
 * Interface state, not model data: saved views and the sun of a view come with M3.
 */
import {
  DEFAULT_LATITUDE,
  DOOR,
  type ElementId,
  type Model,
  type SCENE_STYLES,
  type SceneCut,
  type Vec3,
} from "@grafita/core";
import { sunDirection, sunPosition } from "@grafita/geometry";

export type Projection = "perspective" | "orthographic";
export type Style3d = (typeof SCENE_STYLES)[number];

export interface View3dSettings {
  readonly projection: Projection;
  readonly style: Style3d;
  readonly sun: boolean;
  /** 1 to 12. */
  readonly month: number;
  /** Solar hour, 6 to 18. */
  readonly hour: number;
  /** The cut plane (M5C.6); none shows the whole model. */
  readonly cut?: SceneCut | undefined;
  /** Pavimentos explodidos (M5C.10): the gap added between levels; none keeps them together. */
  readonly explode?: number | undefined;
}

export const INITIAL_VIEW3D: View3dSettings = {
  projection: "perspective",
  style: "grey",
  sun: true,
  month: 6,
  hour: 10,
};

/** The gap between exploded levels (M5C.10), in millimetres. */
export const EXPLODE_GAP = 6000;

/** Day of the year in the middle of `month` (1 to 12). */
export const midMonthDay = (month: number): number => Math.round((month - 0.5) * (365 / 12));

/** Unit vector towards the sun, or undefined when the sun is off or below the horizon. */
export const sunVector = (model: Model, settings: View3dSettings): Vec3 | undefined => {
  if (!settings.sun) return undefined;
  const latitude = model.project.latitude ?? DEFAULT_LATITUDE;
  const position = sunPosition(latitude, { day: midMonthDay(settings.month), hour: settings.hour });
  const direction = sunDirection(position, model.project.north ?? 0);
  return direction.z > 0 ? direction : undefined;
};

/** The elements a walk passes through (M7.1): door leaves, open or not. */
export const passableOf = (model: Model): ReadonlySet<ElementId> =>
  new Set([...model.elements.values()].filter((e) => e.kind === DOOR).map((e) => e.id));
