/**
 * An imported 3D object (M4.11, ADR-036) in plan and in 3D. The plan draws the footprint worked
 * out at import, like a piece of furniture (thin when it starts above the cut height); the 3D
 * view places the triangles of its mesh asset. A missing or invalid asset shows nothing in 3D.
 */
import {
  applyAffine,
  decodeMesh,
  MESH_MIME,
  OBJECT3D,
  vec2,
  type Element,
  type ImageAsset,
  type MeshGroup,
  type Model,
  type Object3dProps,
} from "@grafita/core";
import type { Mesh } from "@grafita/geometry";
import { furnitureMatrix, seenFromAbove } from "../furniture/furniture-plan.ts";
import { PLAN_CUT_HEIGHT } from "../joinery/joinery-model.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";

const drawn = new WeakMap<object, readonly DrawingPrimitive[]>();

const planOf = (element: Element): readonly DrawingPrimitive[] => {
  const props = element.props as unknown as Object3dProps;
  const m = furnitureMatrix(props);
  const ring = props.outline.map((q) => applyAffine(m, q));
  const seen = seenFromAbove(element.id, [{ ring, z0: 0, z1: props.height }]);
  return props.elevation >= PLAN_CUT_HEIGHT
    ? seen.map((p) => (p.kind === "fill" ? { ...p, tone: "surface" } : { ...p, style: "hatch" }))
    : seen;
};

export const object3dPlan: PlanRepresentation = {
  kind: OBJECT3D,
  draw: (element: Element) => {
    const known = drawn.get(element);
    if (known !== undefined) return known;
    const primitives = planOf(element);
    drawn.set(element, primitives);
    return primitives;
  },
};

const decoded = new WeakMap<ImageAsset, readonly MeshGroup[] | undefined>();

/** The groups of the object's mesh asset, decoded once per asset. */
export const object3dGroups = (model: Model, props: Object3dProps): readonly MeshGroup[] => {
  const asset = model.assets.get(props.assetId);
  if (asset?.mime !== MESH_MIME) return [];
  if (!decoded.has(asset)) decoded.set(asset, decodeMesh(asset.data));
  return decoded.get(asset) ?? [];
};

const placed = (group: MeshGroup, props: Object3dProps): Mesh => {
  const m = furnitureMatrix(props);
  const positions: number[] = [];
  for (let i = 0; i < group.positions.length; i += 3) {
    const q = applyAffine(m, vec2(group.positions[i] ?? 0, group.positions[i + 1] ?? 0));
    positions.push(q.x, q.y, (group.positions[i + 2] ?? 0) + props.elevation);
  }
  // A mirror turns the triangles inside out: their order is reversed to keep normals outwards.
  const indices = props.mirrored
    ? group.indices.map((_, i, all) => all[i - (i % 3) + (2 - (i % 3))] ?? 0)
    : group.indices;
  return { positions, indices };
};

const object3dSolids = (element: Element, model: Model): readonly Solid[] => {
  const props = element.props as unknown as Object3dProps;
  return object3dGroups(model, props).map((group) => ({
    source: element.id,
    mesh: placed(group, props),
    material: "furniture",
  }));
};

export const OBJECT3D_SOLIDS: SolidRepresentation = { kind: OBJECT3D, solids: object3dSolids };
