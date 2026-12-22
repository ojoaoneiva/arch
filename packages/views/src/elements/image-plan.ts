/**
 * Base images (M1.7) on the plan: the outline is four `frame` lines, so the image can be picked,
 * snapped to and calibrated; the picture itself is drawn by the renderer from
 * `imagePlacements`, under the drawing, outside the primitive list.
 */
import {
  IMAGE,
  imageCorners,
  imageMatrix,
  type Affine2,
  type AssetId,
  type ElementId,
  type ImageProps,
  type LevelId,
  type Model,
} from "@grafita/core";
import { isOnVisibleLayer } from "../plan/derive-plan.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { LinePrimitive } from "../primitives/primitives.ts";

export const imagePlan: PlanRepresentation = {
  kind: IMAGE,
  draw: (element) => {
    const corners = imageCorners(element.props as unknown as ImageProps);
    return corners.map((a, i): LinePrimitive => ({
      kind: "line",
      source: element.id,
      a,
      b: corners[(i + 1) % corners.length] ?? a,
      style: "frame",
    }));
  },
};

/** Where a base image goes: `matrix` maps its unit square (y up) onto the plan. */
export interface ImagePlacement {
  readonly source: ElementId;
  readonly assetId: AssetId;
  readonly matrix: Affine2;
}

/** The base images of a level, on visible layers, in drawing order. */
export const imagePlacements = (model: Model, levelId: LevelId): ImagePlacement[] =>
  [...model.elements.values()]
    .filter((e) => e.kind === IMAGE && e.levelId === levelId && isOnVisibleLayer(model, e))
    .map((e) => {
      const props = e.props as unknown as ImageProps;
      return { source: e.id, assetId: props.assetId, matrix: imageMatrix(props) };
    });
