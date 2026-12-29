/** Fills as triangles for renderers (earcut through geometry), in plan millimetres. */
import { triangulate } from "@grafita/geometry";
import type { Vec2 } from "@grafita/core";
import type { FillPrimitive } from "./primitives.ts";

/** Three points per triangle. */
export const fillTriangles = ({ ring, holes }: FillPrimitive): readonly Vec2[] => {
  if (holes === undefined) return triangulate(ring).map((index) => ring[index] as Vec2);
  const points = [ring, ...holes].flat();
  return triangulate(ring, holes).map((index) => points[index] as Vec2);
};
