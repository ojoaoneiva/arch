/**
 * The block-insert element: places a block definition. Its matrix is, applied in this order,
 * an optional mirror across the block's x axis, a uniform scale, a rotation and a move to
 * `position`. A new transform m (move, rotate, mirror, scale) composes with it: the position
 * maps through m, the scale grows by m's length factor, a mirror flips `mirrored`, and the
 * rotation becomes the direction of the image of the block's x axis.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import {
  applyAffine,
  compose,
  IDENTITY,
  lengthFactor,
  mirrors,
  reflection,
  rotation,
  scaling,
  translation,
  type Affine2,
} from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "./plan-geometry.ts";
import type { BlockId } from "../ids.ts";

export const BLOCK_INSERT = "block-insert";

export interface BlockInsertProps {
  readonly blockId: BlockId;
  readonly position: Vec2;
  readonly rotation: number;
  readonly scale: number;
  readonly mirrored: boolean;
}

export const blockInsertSchema = z.object({
  blockId: z.uuid().transform((v) => v as BlockId),
  position: pointSchema,
  rotation: angleSchema,
  scale: z.number().positive().max(1_000_000),
  mirrored: z.boolean(),
});

const ORIGIN = vec2(0, 0);

export const blockMatrix = (p: BlockInsertProps): Affine2 => {
  const flip = p.mirrored ? reflection(ORIGIN, vec2(1, 0)) : IDENTITY;
  const sized = compose(flip, scaling(ORIGIN, p.scale));
  return compose(compose(sized, rotation(ORIGIN, p.rotation)), translation(p.position));
};

const transformInsert = (p: BlockInsertProps, m: Affine2): BlockInsertProps => {
  const axis = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const image = vec2(m.a * axis.x + m.c * axis.y, m.b * axis.x + m.d * axis.y);
  return {
    ...p,
    position: applyAffine(m, p.position),
    rotation: Math.atan2(image.y, image.x),
    scale: p.scale * lengthFactor(m),
    mirrored: p.mirrored !== mirrors(m),
  };
};

export const blockInsertDefinition: ElementDefinition = {
  kind: BLOCK_INSERT,
  schema: blockInsertSchema,
  transform: (props, m) => ({ ...transformInsert(props as unknown as BlockInsertProps, m) }),
};
