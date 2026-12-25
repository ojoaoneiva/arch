/// <reference lib="dom" />
/**
 * What the realistic render shows (M5C.16, ADR-059): the solids with their physical materials,
 * the grown trees in place of the simple vegetation volumes, the library's models in place of
 * their stand-in volumes (M8), and grass on the terrain. A cut plane leaves out what lies
 * wholly on its cut side, as in the path tracer.
 */
import { BufferAttribute, BufferGeometry, Mesh, Object3D } from "three";
import { vec3 } from "@grafita/core";
import type { LibraryPlacement, Solid } from "@grafita/views";
import { modelSet } from "../../library/gpu/model-set.ts";
import { boundsOf, type Bounds } from "../../scene/camera-math.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import { photoSolids } from "../../photoreal/photo-scene.ts";
import { coverOf, scatterGrass } from "../grass-scatter.ts";
import { sceneGeometry, type SceneGeometry } from "../realistic-geometry.ts";
import type { TreeRequest } from "../tree-placement.ts";
import { grassMesh } from "./realistic-grass.ts";
import { materialSet, type MaterialSet } from "./realistic-materials.ts";
import { growTrees } from "./realistic-trees.ts";

export interface RealisticContent {
  readonly root: Object3D;
  /** Of the solids and the trees, in model millimetres (for the sun's shadow box). */
  readonly bounds: Bounds;
  readonly materials: MaterialSet;
  readonly dispose: () => void;
}

/** The most grass tufts in a render, and how dense they grow (per m²). */
const GRASS = { max: 60_000, density: 40, seed: 11 };

/** What casts grass off: what stands on the ground. */
const COVERS: ReadonlySet<Solid["material"]> = new Set(["wall", "slab", "floor", "structure"]);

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

/** The bounds of the solids, grown to hold every tree. */
const boundsWith = (solids: readonly Solid[], trees: readonly TreeRequest[]): Bounds => {
  const own = boundsOf(solids) ?? { min: vec3(0, 0, 0), max: vec3(0, 0, 0) };
  return trees.reduce<Bounds>(
    ({ min, max }, t) => ({
      min: vec3(
        Math.min(min.x, t.base.x - t.canopy / 2),
        Math.min(min.y, t.base.y - t.canopy / 2),
        Math.min(min.z, t.base.z),
      ),
      max: vec3(
        Math.max(max.x, t.base.x + t.canopy / 2),
        Math.max(max.y, t.base.y + t.canopy / 2),
        Math.max(max.z, t.base.z + t.height),
      ),
    }),
    own,
  );
};

const solidsRoot = (solids: readonly Solid[], materials: MaterialSet) => {
  const root = new Object3D();
  const terrains: SceneGeometry[] = [];
  const covers: SceneGeometry[] = [];
  for (const solid of solids) {
    const geometry = sceneGeometry(solid.mesh);
    if (solid.material === "terrain") terrains.push(geometry);
    if (COVERS.has(solid.material)) covers.push(geometry);
    const mesh = new Mesh(bufferOf(geometry), materials.of(solid));
    // The terrain's own sides would shade the lawn around it in a hard band.
    mesh.castShadow = solid.material !== "glass" && solid.material !== "terrain";
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return { root, terrains, covers };
};

export interface ContentRequest {
  readonly solids: readonly Solid[];
  readonly trees: readonly TreeRequest[];
  readonly models?: readonly LibraryPlacement[] | undefined;
  /** An imported model's file (M8), from the project's assets. */
  readonly imported?: ((assetId: string) => Uint8Array | undefined) | undefined;
  /** Where the camera stands (scene metres): the models' levels of detail. */
  readonly eye: readonly [number, number, number];
  readonly plane?: CutPlane | undefined;
  readonly signal: AbortSignal;
}

export const realisticContent = async (request: ContentRequest): Promise<RealisticContent> => {
  const shown = photoSolids(request.solids, request.plane);
  const solids = shown.filter(drawn);
  const materials = materialSet();
  const { root, terrains, covers } = solidsRoot(solids, materials);
  const tufts = scatterGrass(terrains, coverOf(covers), GRASS);
  const grass = tufts.length > 0 ? grassMesh(tufts) : undefined;
  if (grass !== undefined) root.add(grass);
  const trees = await growTrees(request.trees, request.signal);
  root.add(trees.root);
  const models = modelSet(request.models ?? [], {
    imported: request.imported ?? (() => undefined),
    eye: request.eye,
    bias: 1.5,
    signal: request.signal,
  });
  await Promise.all([models.ready, materials.ready()]);
  root.add(models.root);
  return {
    root,
    // The stand-in volumes hold the models' room in the shadow box.
    bounds: boundsWith(
      shown.filter((s) => drawn(s) || s.proxy === true),
      request.trees,
    ),
    materials,
    dispose: () => {
      root.traverse((o) => {
        if (o instanceof Mesh && o.parent === root) (o.geometry as BufferGeometry).dispose();
      });
      (grass?.material as { dispose?: () => void } | undefined)?.dispose?.();
      trees.dispose();
      models.dispose();
      materials.dispose();
    },
  };
};
