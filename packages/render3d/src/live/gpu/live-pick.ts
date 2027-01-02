/// <reference lib="dom" />
/**
 * Picking in the live view (M7.3, M10.6). A batch joins hundreds of solids in one mesh, so a
 * plain ray test walks every triangle; a bounding volume hierarchy (three-mesh-bvh), built the
 * first time a mesh is asked, skips the far ones. It keeps the triangles' order (`indirect`), which
 * is what tells the element of each.
 */
import type { Ray, Vector3 } from "three";
import { DoubleSide, Raycaster, Vector2, type Mesh } from "three";
import { MeshBVH } from "three-mesh-bvh";
import type { Vec3 } from "@grafita/core";
import type { Hit3d, Ray3d } from "../../scene/hit.ts";
import { fromScene } from "./live-camera.ts";
import type { Live } from "./live-state.ts";
import type { Pickable } from "./live-content.ts";

const trees = new WeakMap<Mesh, MeshBVH>();

const treeOf = (mesh: Mesh): MeshBVH => {
  const known = trees.get(mesh);
  if (known !== undefined) return known;
  const tree = new MeshBVH(mesh.geometry, { indirect: true });
  trees.set(mesh, tree);
  return tree;
};

const casterAt = (live: Live, canvas: HTMLCanvasElement, x: number, y: number): Raycaster => {
  const ndc = new Vector2((x / canvas.clientWidth) * 2 - 1, -(y / canvas.clientHeight) * 2 + 1);
  const caster = new Raycaster();
  caster.setFromCamera(ndc, live.cam.camera);
  return caster;
};

const direction = (v: Vector3): Vec3 => ({ x: v.x, y: -v.z, z: v.y });

export const liveRay = (live: Live, canvas: HTMLCanvasElement, x: number, y: number): Ray3d => {
  const { ray } = casterAt(live, canvas, x, y);
  const scale = live.cam.camera.projectionMatrix.elements[5];
  return {
    origin: fromScene(ray.origin),
    direction: direction(ray.direction),
    pixel: 0,
    spread: 2 / (scale * canvas.clientHeight),
  };
};

interface Nearest {
  readonly pickable: Pickable;
  readonly distance: number;
  readonly triangle: number;
  readonly point: Vector3;
  readonly normal: Vector3;
}

type Span = readonly [near: number, far: number];

const hitOf = (pickable: Pickable, ray: Ray, [near, far]: Span): Nearest | undefined => {
  const sphere = pickable.mesh.geometry.boundingSphere;
  if (sphere !== null && !ray.intersectsSphere(sphere)) return undefined;
  const hit = treeOf(pickable.mesh).raycastFirst(ray, DoubleSide, near, far);
  if (hit?.faceIndex === undefined || hit.faceIndex === null) return undefined;
  const normal = hit.face?.normal ?? ray.direction.clone().negate();
  return { pickable, distance: hit.distance, triangle: hit.faceIndex, point: hit.point, normal };
};

const nearestOf = (
  pickables: readonly Pickable[],
  ray: Ray,
  span: Span | undefined,
): Nearest | undefined => {
  if (span === undefined) return undefined;
  let best: Nearest | undefined;
  for (const pickable of pickables) {
    const hit = hitOf(pickable, ray, span);
    if (hit !== undefined && (best === undefined || hit.distance < best.distance)) best = hit;
  }
  return best;
};

export const liveHit = (
  live: Live,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
): Hit3d | undefined => {
  const caster = casterAt(live, canvas, x, y);
  const best = nearestOf(live.content?.pickables ?? [], caster.ray, live.clip.span(caster.ray));
  const source = best?.pickable.sources[best.triangle];
  if (best === undefined || source === undefined) return undefined;
  const normal = best.normal.clone();
  if (normal.dot(caster.ray.direction) > 0) normal.negate();
  return {
    source,
    level: best.pickable.levels[best.triangle],
    point: fromScene(best.point),
    normal: direction(normal),
  };
};
