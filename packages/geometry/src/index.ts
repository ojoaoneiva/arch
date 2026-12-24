/** Public API of @grafita/geometry: pure geometric operations on plan and model data. */
export * from "./segment/segment.ts";
export * from "./intersect/intersect.ts";
export * from "./offset/offset.ts";
export * from "./curves/curve.ts";
export * from "./curves/trim.ts";
export * from "./curves/extend.ts";
export * from "./curves/offset-curve.ts";
export * from "./hatch/hatch.ts";
export * from "./hatch/clip-segment.ts";
export type { WallAxis, Interval } from "./walls/wall-ends.ts";
export * from "./walls/wall-layout.ts";
export { NODE_TOLERANCE_MM } from "./walls/wall-joins.ts";
export * from "./polygon/polygon.ts";
export * from "./polygon/regions.ts";
export * from "./polygon/mesh.ts";
export * from "./sun/sun.ts";
export * from "./terrain/tin.ts";
export * from "./terrain/contours.ts";
