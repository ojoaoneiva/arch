/** Shared schemas for plan geometry: coordinates in mm within the drawing limit. */
import { z } from "zod";
import type { Affine2 } from "../transform2.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";

/** Drawings stay within ±10 km of the project origin: beyond that float precision degrades. */
export const COORDINATE_LIMIT_MM = 10_000_000;

export const coordinateSchema = z.number().min(-COORDINATE_LIMIT_MM).max(COORDINATE_LIMIT_MM);
export const pointSchema = z.object({ x: coordinateSchema, y: coordinateSchema });
export const lengthSchema = z.number().positive().max(COORDINATE_LIMIT_MM);
export const angleSchema = z
  .number()
  .min(-4 * Math.PI)
  .max(4 * Math.PI);

export const mapPoints = (points: readonly Vec2[], m: Affine2): readonly Vec2[] =>
  points.map((point) => applyAffine(m, point));
