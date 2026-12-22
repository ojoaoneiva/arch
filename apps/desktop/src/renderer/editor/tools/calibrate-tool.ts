/**
 * Calibrate (M1.7): sets the scale of a base image from a known length. Click two points on
 * the image (e.g. the ends of a wall whose length is written on the scan), then type the real
 * distance in mm: the image is scaled about the first point by real ÷ measured, as one command.
 *
 * Geometry note: to know whether a click is on an image, the click is taken back through the
 * image's matrix to its unit square: inverting the 2 × 2 part gives (u, v), and the point is
 * on the image when both are between 0 and 1.
 */
import {
  distance2,
  IMAGE,
  imageMatrix,
  scaling,
  transformElements,
  type ElementId,
  type ImageProps,
  type LevelId,
  type Model,
  type Vec2,
} from "@grafita/core";
import { hintOnly, previewLine, type Tool, type ToolStep } from "./tool.ts";

export const CALIBRATE_HINTS = {
  first: "hint.calibrateFirst",
  noImage: "hint.calibrateNoImage",
  second: "hint.calibrateSecond",
  distance: "hint.calibrateDistance",
} as const;

const onImage = (props: ImageProps, p: Vec2): boolean => {
  const m = imageMatrix(props);
  const det = m.a * m.d - m.b * m.c;
  if (det === 0) return false;
  const x = p.x - m.e;
  const y = p.y - m.f;
  const u = (m.d * x - m.c * y) / det;
  const v = (m.a * y - m.b * x) / det;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
};

/** The topmost (last drawn) base image under `p` on the level. */
export const imageAt = (model: Model, levelId: LevelId, p: Vec2): ElementId | undefined =>
  [...model.elements.values()]
    .filter((e) => e.kind === IMAGE && e.levelId === levelId)
    .findLast((e) => onImage(e.props as unknown as ImageProps, p))?.id;

interface Calibration {
  readonly image: ElementId;
  readonly first: Vec2;
  readonly second?: Vec2;
}

export const createCalibrateTool = (): Tool => {
  let state: Calibration | undefined;
  const waiting = (): ToolStep => {
    if (state === undefined) return hintOnly(CALIBRATE_HINTS.first);
    if (state.second === undefined)
      return { ...hintOnly(CALIBRATE_HINTS.second), anchor: state.first };
    return {
      ...hintOnly(CALIBRATE_HINTS.distance),
      preview: [previewLine(state.first, state.second)],
    };
  };
  return {
    start: () => {
      state = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (state === undefined) {
        const image = imageAt(context.model, context.levelId, point);
        if (image === undefined) return hintOnly(CALIBRATE_HINTS.noImage);
        state = { image, first: point };
      } else if (state.second === undefined && distance2(state.first, point) > 0) {
        state = { ...state, second: point };
      }
      return waiting();
    },
    pointerMove: (_context, cursor) =>
      state !== undefined && state.second === undefined
        ? { ...waiting(), preview: [previewLine(state.first, cursor)] }
        : waiting(),
    typed: (_context, value) => {
      if (state?.second === undefined || !(value > 0)) return undefined;
      const factor = value / distance2(state.first, state.second);
      const command = transformElements([state.image], scaling(state.first, factor));
      state = undefined;
      return { ...waiting(), command };
    },
  };
};
