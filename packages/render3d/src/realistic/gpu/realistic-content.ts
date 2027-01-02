/// <reference lib="dom" />
/**
 * What the realistic render shows (M5C.16, ADR-059): the solids with their physical materials,
 * the library's models (plants included) in place of their stand-in volumes (M8), and grass on
 * the terrain. A cut plane cuts both, with black faces on the solids (M11.1).
 */
import { BufferAttribute, BufferGeometry, Mesh, Object3D } from "three";
import { ClippingGroup } from "three/webgpu";
import { scenePlane } from "../../live/gpu/live-clip.ts";
import { vec3 } from "@grafita/core";
import type { LibraryPlacement, Solid } from "@grafita/views";
import { modelSet } from "../../library/gpu/model-set.ts";
import { boundsOf, type Bounds } from "../../scene/camera-math.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import { cutSolids } from "../../scene/cut-solids.ts";
import { coverOf, growsGrass, scatterGrass } from "../grass-scatter.ts";
import { groundPlan, type GroundPlan } from "../ground-plan.ts";
import { sceneGeometry, type SceneGeometry } from "../realistic-geometry.ts";
import { grassMesh } from "./realistic-grass.ts";
import type { MirrorLimits } from "./mirror-materials.ts";
import { materialSet, type MaterialSet } from "./realistic-materials.ts";

export interface RealisticContent {
  readonly root: Object3D;
  /** Of the solids, in model millimetres (for the sun's shadow box). */
  readonly bounds: Bounds;
  readonly ground: GroundPlan;
  readonly materials: MaterialSet;
  readonly dispose: () => void;
}

/** The most grass tufts in a render, and how dense they grow (per m²). */
const GRASS = { max: 60_000, density: 40, seed: 11 };

/** What casts grass off: what stands on the ground. */
const COVERS: ReadonlySet<Solid["material"]> = new Set(["wall", "slab", "floor", "structure"]);

/** The terrain's own sides would shade the lawn around it in a hard band. */
const NO_SHADOW: ReadonlySet<Solid["material"]> = new Set(["glass", "terrain", "water"]);

const bufferOf = (geometry: SceneGeometry): BufferGeometry => {
  const buffer = new BufferGeometry();
  buffer.setAttribute("position", new BufferAttribute(geometry.positions, 3));
  buffer.setAttribute("normal", new BufferAttribute(geometry.normals, 3));
  buffer.setAttribute("uv", new BufferAttribute(geometry.uvs, 2));
  return buffer;
};

const drawn = (solid: Solid): boolean =>
  solid.material !== "vegetation" &&
  solid.proxy !== true &&
  !(solid.skin === true && solid.material === "glass");

const solidsRoot = (solids: readonly Solid[], materials: MaterialSet) => {
  const root = new Object3D();
  const terrains: SceneGeometry[] = [];
  const covers: SceneGeometry[] = [];
  for (const solid of solids) {
    const geometry = sceneGeometry(solid.mesh, solid.smooth);
    if (growsGrass(solid)) terrains.push(geometry);
    if (COVERS.has(solid.material)) covers.push(geometry);
    const mesh = new Mesh(bufferOf(geometry), materials.of(solid));
    mesh.castShadow = !NO_SHADOW.has(solid.material);
    mesh.receiveShadow = true;
    // The path tracer makes its own glass, water and lamps of it (photo-materials.ts).
    Object.assign(mesh.userData, { solid });
    root.add(mesh);
  }
  return { root, terrains, covers };
};

export interface ContentRequest {
  readonly solids: readonly Solid[];
  readonly models?: readonly LibraryPlacement[] | undefined;
  /** An imported model's file (M8), from the project's assets. */
  readonly imported?: ((assetId: string) => Uint8Array | undefined) | undefined;
  /** Where the camera stands (scene metres): the models' levels of detail. */
  readonly eye: readonly [number, number, number];
  readonly plane?: CutPlane | undefined;
  readonly mirrors?: MirrorLimits | undefined;
  /** Grass tufts at most. */
  readonly grass?: number | undefined;
  readonly signal: AbortSignal;
}

/** The library's models are cut as they are drawn: they have no solids to cut. */
const cutModels = (models: Object3D, plane: CutPlane | undefined): Object3D => {
  if (plane === undefined) return models;
  const group = new ClippingGroup();
  Object.assign(group, { clipShadows: true, clippingPlanes: [scenePlane(plane)] });
  return group.add(models);
};

export const realisticContent = async (request: ContentRequest): Promise<RealisticContent> => {
  const shown = cutSolids(request.solids, request.plane);
  const solids = shown.filter(drawn);
  const materials = materialSet(solids, request.mirrors);
  const { root, terrains, covers } = solidsRoot(solids, materials);
  const tufts = scatterGrass(terrains, coverOf(covers), {
    ...GRASS,
    max: request.grass ?? GRASS.max,
  });
  const grass = tufts.length > 0 ? grassMesh(tufts) : undefined;
  if (grass !== undefined) root.add(grass);
  const models = modelSet(request.models ?? [], {
    imported: request.imported ?? (() => undefined),
    eye: request.eye,
    bias: 1.5,
    signal: request.signal,
  });
  await Promise.all([models.ready, materials.ready()]);
  root.add(materials.mirrors.root, cutModels(models.root, request.plane));
  return {
    root,
    ground: groundPlan(solids),
    // The stand-in volumes hold the models' room in the shadow box.
    bounds: boundsOf(shown.filter((s) => drawn(s) || s.proxy === true)) ?? {
      min: vec3(0, 0, 0),
      max: vec3(0, 0, 0),
    },
    materials,
    dispose: () => {
      root.traverse((o) => {
        if (o instanceof Mesh && o.parent === root) (o.geometry as BufferGeometry).dispose();
      });
      (grass?.material as { dispose?: () => void } | undefined)?.dispose?.();
      models.dispose();
      materials.dispose();
    },
  };
};
