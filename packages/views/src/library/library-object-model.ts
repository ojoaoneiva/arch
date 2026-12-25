/**
 * Library objects (M8, ADR-062) in plan and in the working 3D views.
 *
 * Plan: trees and palms as seen from above in the drawing conventions (a lobed canopy with its
 * trunk; a palm's fronds as a star), shrubs and plants as a lobed outline; everything else by
 * its footprint, like a piece of furniture, drawn thin when it hangs above the plan's cut (a
 * wall lamp, a pendant). 3D: the footprint raised to the model's height, a stand-in volume
 * (`proxy`) the realistic views replace with the model itself.
 *
 * Local frame: the catalog's footprint in millimetres, centred on the base, the model's front
 * towards −y (glTF's +z); placed like furniture (mirror, rotate, move) after its scale.
 */
import {
  applyAffine,
  importedAsset,
  LIBRARY_OBJECT,
  vec2,
  type Element,
  type ElementId,
  type LibraryObjectProps,
  type Vec2,
} from "@grafita/core";
import { modelEntry, type ModelCategory } from "@grafita/content";
import { extrude } from "@grafita/geometry";
import { furnitureMatrix, seenFromAbove } from "../furniture/furniture-plan.ts";
import { PLAN_CUT_HEIGHT } from "../joinery/joinery-model.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { canopyRing } from "../vegetation/vegetation-model.ts";

/** What the views need of a library object's model, at scale 1. */
export interface LibraryShape {
  /** Footprint, local millimetres, counter-clockwise. */
  readonly outline: readonly Vec2[];
  readonly height: number;
  /** Undefined for an imported model. */
  readonly category: ModelCategory | undefined;
}

const PLANTS: ReadonlySet<ModelCategory> = new Set([
  "tree",
  "palm",
  "shrub",
  "plant",
  "flower",
  "grass",
]);

export const isPlant = (category: ModelCategory | undefined): boolean =>
  category !== undefined && PLANTS.has(category);

export const libraryShape = (p: LibraryObjectProps): LibraryShape | undefined => {
  if (importedAsset(p.model) !== undefined)
    return p.outline === undefined || p.height === undefined
      ? undefined
      : { outline: p.outline, height: p.height, category: undefined };
  const entry = modelEntry(p.model);
  const variant = entry?.variants[Math.min(p.variant, entry.variants.length - 1)];
  if (entry === undefined || variant === undefined) return undefined;
  return {
    outline: variant.outline.map(([x, y]) => vec2(x, y)),
    height: variant.size[2],
    category: entry.category,
  };
};

/** The footprint in plan: scaled, mirrored, turned and moved. */
export const placedOutline = (p: LibraryObjectProps, shape: LibraryShape): Vec2[] => {
  const m = furnitureMatrix(p);
  return shape.outline.map((q) => applyAffine(m, vec2(q.x * p.scale, q.y * p.scale)));
};

const radiusOf = (p: LibraryObjectProps, shape: LibraryShape): number =>
  Math.max(...shape.outline.map((q) => Math.hypot(q.x, q.y))) * p.scale;

const closed = (source: ElementId, ring: readonly Vec2[]): DrawingPrimitive[] =>
  ring.map((a, i) => ({
    kind: "line",
    source,
    a,
    b: ring[(i + 1) % ring.length] as Vec2,
    style: "object",
  }));

const canopyOf = (p: LibraryObjectProps, radius: number): Vec2[] =>
  canopyRing({ ...p, species: "oak", height: 1, canopy: 2 * radius, baseOffset: 0 });

const trunkOf = (source: ElementId, centre: Vec2, radius: number): DrawingPrimitive => ({
  kind: "arc",
  source,
  center: centre,
  radius,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style: "object",
});

/** A palm from above: fronds as rays and a star through their tips and the gaps between. */
const palmSymbol = (source: ElementId, p: LibraryObjectProps, radius: number) => {
  const fronds = 9;
  const at = (t: number, r: number): Vec2 =>
    vec2(p.position.x + r * Math.cos(t), p.position.y + r * Math.sin(t));
  const star = Array.from({ length: 2 * fronds }, (_, i) =>
    at(p.rotation + (Math.PI * i) / fronds, i % 2 === 0 ? radius : radius * 0.62),
  );
  const rays: DrawingPrimitive[] = Array.from({ length: fronds }, (_, i) => {
    const t = p.rotation + (2 * Math.PI * i) / fronds;
    return { kind: "line", source, a: at(t, radius * 0.08), b: at(t, radius), style: "object" };
  });
  return [...closed(source, star), ...rays, trunkOf(source, p.position, radius * 0.06)];
};

const plantSymbol = (element: Element, shape: LibraryShape): DrawingPrimitive[] => {
  const p = element.props as unknown as LibraryObjectProps;
  const radius = radiusOf(p, shape);
  if (shape.category === "palm") return palmSymbol(element.id, p, radius);
  const canopy = closed(element.id, canopyOf(p, radius));
  if (shape.category !== "tree") return canopy;
  return [...canopy, trunkOf(element.id, p.position, Math.max(50, radius * 0.08))];
};

const footprintOf = (element: Element, shape: LibraryShape): DrawingPrimitive[] => {
  const p = element.props as unknown as LibraryObjectProps;
  const seen = seenFromAbove(element.id, [
    { ring: placedOutline(p, shape), z0: 0, z1: shape.height * p.scale },
  ]);
  return p.elevation >= PLAN_CUT_HEIGHT
    ? seen.map((q) => (q.kind === "fill" ? { ...q, tone: "surface" } : { ...q, style: "hatch" }))
    : seen;
};

const drawn = new WeakMap<object, readonly DrawingPrimitive[]>();

const symbolOf = (element: Element, shape: LibraryShape): DrawingPrimitive[] =>
  isPlant(shape.category) ? plantSymbol(element, shape) : footprintOf(element, shape);

export const libraryObjectPlan: PlanRepresentation = {
  kind: LIBRARY_OBJECT,
  draw: (element: Element) => {
    const known = drawn.get(element);
    if (known !== undefined) return known;
    const shape = libraryShape(element.props as unknown as LibraryObjectProps);
    const primitives = shape === undefined ? [] : symbolOf(element, shape);
    drawn.set(element, primitives);
    return primitives;
  },
};

/** sRGB colours of the stand-in volumes: leaves, and a neutral for objects. */
const LEAVES = [0.36, 0.5, 0.3] as const;

const librarySolids = (element: Element): readonly Solid[] => {
  const p = element.props as unknown as LibraryObjectProps;
  const shape = libraryShape(p);
  if (shape === undefined) return [];
  const plant = isPlant(shape.category);
  const mesh = extrude(placedOutline(p, shape), p.elevation, p.elevation + shape.height * p.scale);
  return [
    {
      source: element.id,
      mesh,
      material: plant ? "vegetation" : "furniture",
      ...(plant ? { color: LEAVES } : {}),
      proxy: true,
    },
  ];
};

export const LIBRARY_OBJECT_SOLIDS: SolidRepresentation = {
  kind: LIBRARY_OBJECT,
  solids: librarySolids,
};
