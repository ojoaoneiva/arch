/**
 * The 3D view's own state, shared by its pane and by Properties (M11.3): the settings, the
 * model's extent (where the cut plane may stand) and whether the plane is selected. Interface
 * state: a saved 3D view keeps the settings, never the rest.
 */
import type { SceneCut } from "@grafita/core";
import { cutRange, middleCut, type Bounds } from "@grafita/render3d";
import { INITIAL_VIEW3D, type View3dSettings } from "./bim/view3d-options.ts";

export interface SceneState {
  readonly settings: View3dSettings;
  readonly bounds: Bounds | undefined;
  /** The 3D view is on screen: Properties shows what is its own. */
  readonly shown: boolean;
  readonly cutSelected: boolean;
}

export const INITIAL_SCENE: SceneState = {
  settings: INITIAL_VIEW3D,
  bounds: undefined,
  shown: false,
  cutSelected: false,
};

/** A plane across the middle of the model, or the one there is taken away. */
export const cutToggle = (
  cut: SceneCut | undefined,
  bounds: Bounds | undefined,
): SceneCut | undefined =>
  cut !== undefined || bounds === undefined ? undefined : middleCut("longitudinal", bounds);

/** The cut after an edit: in the model's extent, in the middle when it turns another way. */
export const cutEdited = (cut: SceneCut, patch: Partial<SceneCut>, bounds: Bounds): SceneCut => {
  const next = { ...cut, ...patch };
  if (next.direction !== cut.direction) return { ...next, ...middleCut(next.direction, bounds) };
  const { min, max } = cutRange(next.direction, bounds);
  return { ...next, position: Math.min(Math.max(next.position, min), max) };
};
