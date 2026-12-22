/**
 * The base image (M1.7): a picture laid under the drawing, e.g. a scanned plan to trace over.
 * It covers the rectangle `width` × `height` from `position` (its lower-left corner) turned by
 * `rotation`; `mirrored` flips it across its own x axis. Its matrix maps the unit square
 * (0..1 × 0..1, y up) onto the plan, so a transform composes like a block insert's, except that
 * width and height scale separately only when the user calibrates (a uniform factor here).
 */
import { z } from "zod";
import type { AssetId } from "../ids.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import {
  applyAffine,
  compose,
  IDENTITY,
  lengthFactor,
  mirrors,
  reflection,
  rotation,
  translation,
  type Affine2,
} from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "./plan-geometry.ts";

export const IMAGE = "image";

export interface ImageProps {
  readonly assetId: AssetId;
  readonly position: Vec2;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly mirrored: boolean;
}

const size = z.number().positive().max(10_000_000);

export const imageSchema = z.object({
  assetId: z.uuid().transform((v) => v as AssetId),
  position: pointSchema,
  width: size,
  height: size,
  rotation: angleSchema,
  mirrored: z.boolean(),
});

const ORIGIN = vec2(0, 0);

/** Unit square → plan: mirror, stretch to width × height, rotate, move. */
export const imageMatrix = (p: ImageProps): Affine2 => {
  const flip = p.mirrored ? reflection(ORIGIN, vec2(1, 0)) : IDENTITY;
  const stretched = compose(flip, { a: p.width, b: 0, c: 0, d: p.height, e: 0, f: 0 });
  return compose(compose(stretched, rotation(ORIGIN, p.rotation)), translation(p.position));
};

/** The four corners on the plan, counter-clockwise from `position` (when not mirrored). */
export const imageCorners = (p: ImageProps): readonly [Vec2, Vec2, Vec2, Vec2] => {
  const m = imageMatrix(p);
  return [
    applyAffine(m, vec2(0, 0)),
    applyAffine(m, vec2(1, 0)),
    applyAffine(m, vec2(1, 1)),
    applyAffine(m, vec2(0, 1)),
  ];
};

const transformImage = (p: ImageProps, m: Affine2): ImageProps => {
  const axis = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const image = vec2(m.a * axis.x + m.c * axis.y, m.b * axis.x + m.d * axis.y);
  const factor = lengthFactor(m);
  return {
    ...p,
    position: applyAffine(m, p.position),
    rotation: Math.atan2(image.y, image.x),
    width: p.width * factor,
    height: p.height * factor,
    mirrored: p.mirrored !== mirrors(m),
  };
};

export const imageDefinition: ElementDefinition = {
  kind: IMAGE,
  schema: imageSchema,
  transform: (props, m) => ({ ...transformImage(props as unknown as ImageProps, m) }),
};
