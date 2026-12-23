/** Fills as triangles for renderers (earcut through geometry), in plan millimetres. */
import { triangulate } from "@grafita/geometry";
import type { Vec2 } from "@grafita/core";
import type { FillPrimitive } from "./primitives.ts";

/** Three points per triangle. */
export const fillTriangles = (fill: FillPrimitive): readonly Vec2[] =>
  triangulate(fill.ring).map((index) => fill.ring[index] as Vec2);
