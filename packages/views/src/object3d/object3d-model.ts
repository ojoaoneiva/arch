/**
 * An imported 3D object (M4.11, ADR-036) in plan and in 3D. The plan draws the footprint worked
 * out at import, like a piece of furniture (thin when it starts above the cut height); the 3D
 * view places the triangles of its mesh asset. A missing or invalid asset shows nothing in 3D.
 */
import {
  applyAffine,
  decodeMesh,
  HIDDEN_GROUP,
  MESH_MIME,
  OBJECT3D,
  triples,
  vec2,
  type Element,
  type ImageAsset,
  type MeshGroup,
  type Model,
  type Object3dProps,
} from "@grafita/core";
import type { Mesh } from "@grafita/geometry";
import { finishMaterial, surfaceOf } from "../bim/finish-materials.ts";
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

const decoded = new WeakMap<ImageAsset, readonly MeshGroup[]>();

/** The groups of the object's mesh asset, decoded once per asset. */
export const object3dGroups = (model: Model, props: Object3dProps): readonly MeshGroup[] => {
  const asset = model.assets.get(props.assetId);
  if (asset?.mime !== MESH_MIME) return [];
  const known = decoded.get(asset);
  if (known) return known;
  // A damaged asset draws nothing, once.
  const groups = decodeMesh(asset.data) ?? [];
  decoded.set(asset, groups);
  return groups;
};

const placed = (group: MeshGroup, props: Object3dProps): Mesh => {
  const m = furnitureMatrix(props);
  const positions: number[] = [];
  for (const [x, y, z] of triples(group.positions)) {
    const q = applyAffine(m, vec2(x, y));
    positions.push(q.x, q.y, z + props.elevation);
  }
  // A mirror turns the triangles inside out: their order is reversed to keep normals outwards.
  const indices = props.mirrored
    ? triples(group.indices).flatMap(([a, b, c]) => [c, b, a])
    : group.indices;
  return { positions, indices };
};

/** sRGB from 0 to 255, as the file has it, to 0 to 1. */
const channels = ([r, g, b]: MeshGroup["color"]): readonly [number, number, number] => [
  r / 255,
  g / 255,
  b / 255,
];

const object3dSolids = (element: Element, model: Model): readonly Solid[] => {
  const props = element.props as unknown as Object3dProps;
  return object3dGroups(model, props).flatMap((group, i) => {
    const given = props.materials?.[String(i)];
    if (given === HIDDEN_GROUP) return [];
    const finish = finishMaterial(given, model.project);
    const look =
      finish === undefined
        ? { color: channels(group.color) }
        : { color: finish.color, finish: surfaceOf(finish) };
    return [
      {
        source: element.id,
        mesh: placed(group, props),
        material: "furniture" as const,
        smooth: true as const,
        ...look,
      },
    ];
  });
};

export const OBJECT3D_SOLIDS: SolidRepresentation = { kind: OBJECT3D, solids: object3dSolids };
