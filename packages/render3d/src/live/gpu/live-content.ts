/// <reference lib="dom" />
/**
 * What the live realistic view draws (M7.3): the solids joined into one mesh per material
 * (solid-batches.ts), each keeping the element of every triangle for picking; the plants'
 * simple volumes as invisible meshes, so a click on a tree still selects it; and grass on the
 * terrain. Trees are grown apart (they take longer), so the building shows first.
 */
import { Box3, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Object3D } from "three";
import type { ElementId, LevelId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { boundsOf, type Bounds } from "../../scene/camera-math.ts";
import { coverOf, growsGrass, scatterGrass } from "../../realistic/grass-scatter.ts";
import { groundPlan, type GroundPlan } from "../../realistic/ground-plan.ts";
import { sceneGeometry, type SceneGeometry } from "../../realistic/realistic-geometry.ts";
import { grassMesh } from "../../realistic/gpu/realistic-grass.ts";
import type { MirrorLimits } from "../../realistic/gpu/mirror-materials.ts";
import { materialSet, type MaterialSet } from "../../realistic/gpu/realistic-materials.ts";
import { batchSolids, joined } from "../solid-batches.ts";
import { maquetteMaterials } from "./maquette-materials.ts";

export interface Pickable {
  readonly mesh: Mesh;
  readonly sources: readonly ElementId[];
  readonly levels: readonly (LevelId | undefined)[];
}

export type LiveLook = "realistic" | "maquette";

export interface LiveContent {
  readonly root: Object3D;
  readonly pickables: readonly Pickable[];
  readonly bounds: Bounds | undefined;
  readonly ground: GroundPlan;
  /** Where there is moving water, in the scene. */
  readonly waters: readonly Box3[];
  readonly materials: MaterialSet;
  readonly dispose: () => void;
}

const COVERS: ReadonlySet<Solid["material"]> = new Set(["wall", "slab", "floor", "structure"]);
const GRASS_MAX = 60_000;

const bufferOf = (geometry: SceneGeometry): BufferGeometry => {
  const buffer = new BufferGeometry();
  buffer.setAttribute("position", new BufferAttribute(geometry.positions, 3));
  buffer.setAttribute("normal", new BufferAttribute(geometry.normals, 3));
  buffer.setAttribute("uv", new BufferAttribute(geometry.uvs, 2));
  buffer.computeBoundingSphere();
  return buffer;
};

const shown = (solid: Solid): boolean => !(solid.skin === true && solid.material === "glass");

/** A stable key per material object, so solids sharing one join into one mesh. */
const keyer = (materials: MaterialSet) => {
  const ids = new Map<unknown, number>();
  return (solid: Solid): string => {
    const material = materials.of(solid);
    const id = ids.get(material) ?? ids.size;
    ids.set(material, id);
    return `${solid.material}:${String(id)}${solid.proxy === true ? ":proxy" : ""}${solid.faded === true ? ":faded" : ""}`;
  };
};

const PROXY = new MeshBasicMaterial({ visible: false });
/** What lies outside the block being edited (M10.10). */
const FAINT = new MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.1,
  depthWrite: false,
});

const materialFor = (solid: Solid, plant: boolean, materials: MaterialSet) => {
  if (plant) return PROXY;
  return solid.faded === true ? FAINT : materials.of(solid);
};

const NEVER: ReadonlySet<Solid["material"]> = new Set(["glass", "water"]);

const casts = ({ faded, material }: Solid, maquette: boolean): boolean =>
  faded !== true && !NEVER.has(material) && (maquette || material !== "terrain");

const waterBox = (solid: Solid): readonly Box3[] =>
  solid.water === undefined ? [] : [new Box3().setFromArray(sceneGeometry(solid.mesh).positions)];

interface Making {
  readonly materials: MaterialSet;
  /** Everything is a piece of the maquette: the stand-ins too, and the terrain casts shadows. */
  readonly maquette: boolean;
}

const meshes = (solids: readonly Solid[], { materials, maquette }: Making, root: Object3D) => {
  const pickables: Pickable[] = [];
  const terrains: SceneGeometry[] = [];
  const covers: SceneGeometry[] = [];
  for (const batch of batchSolids(solids, keyer(materials))) {
    const parts = batch.solids.map((s) => sceneGeometry(s.mesh, s.smooth));
    const first = batch.solids[0] as Solid;
    if (growsGrass(first)) terrains.push(...parts);
    if (COVERS.has(first.material)) covers.push(...parts);
    // Plants and the library's stand-ins are drawn by their real models; theirs stay pickable.
    const plant = !maquette && (first.material === "vegetation" || first.proxy === true);
    const mesh = new Mesh(bufferOf(joined(parts)), materialFor(first, plant, materials));
    mesh.castShadow = !plant && casts(first, maquette);
    mesh.receiveShadow = !plant;
    root.add(mesh);
    if (batch.pickable) pickables.push({ mesh, sources: batch.sources, levels: batch.levels });
  }
  return { pickables, terrains, covers };
};

export const liveContent = (
  solids: readonly Solid[],
  options: {
    readonly grass: number;
    readonly look: LiveLook;
    readonly mirrors: MirrorLimits;
  },
): LiveContent => {
  const maquette = options.look === "maquette";
  const visible = solids.filter(shown);
  const materials = maquette ? maquetteMaterials() : materialSet(visible, options.mirrors);
  const root = new Object3D();
  const { pickables, terrains, covers } = meshes(visible, { materials, maquette }, root);
  const tufts =
    options.grass > 0 && !maquette
      ? scatterGrass(terrains, coverOf(covers), {
          max: GRASS_MAX,
          density: options.grass,
          seed: 11,
        })
      : new Float32Array();
  const grass = tufts.length > 0 ? grassMesh(tufts) : undefined;
  if (grass !== undefined) root.add(grass);
  root.add(materials.mirrors.root);
  return {
    root,
    pickables,
    bounds: boundsOf(visible),
    ground: groundPlan(visible),
    waters: maquette ? [] : visible.flatMap(waterBox),
    materials,
    dispose: () => {
      pickables.forEach((p) => {
        p.mesh.geometry.dispose();
      });
      root.children.forEach((o) => {
        if (o instanceof Mesh) (o.geometry as BufferGeometry).dispose();
      });
      (grass?.material as { dispose?: () => void } | undefined)?.dispose?.();
      materials.dispose();
    },
  };
};
