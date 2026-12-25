/// <reference lib="dom" />
/**
 * Realistic trees (M5C.17, ADR-059) grown by ez-tree (MIT, by Daniel Greenheck): branches as
 * tapered tubes with bark, leaves as textured cards, all generated from a preset and a seed on
 * this machine. Its bark textures are CC0 (Poly Haven, TextureCan) and travel inside the
 * package as data: URIs, so nothing is fetched.
 *
 * Each shape (tree-placement.ts picks it) is grown once per session and kept, so the live view
 * and the render share it and a new cut or engine does not grow it again; it is drawn as
 * instances, one per tree of that shape: the GPU draws a hundred copies about as fast as one.
 * Growing is heavy work on the main thread (a big crown has tens of thousands of leaf cards),
 * so shapes are grown one at a time with a pause between them, and the live view grows a
 * lighter level of detail: one level of twigs fewer (about five times fewer branches and leaf
 * cards), with more and larger leaves on what is left, so the crown keeps its mass. The
 * package's own materials carry a wind animation for WebGL only; the trees take their textures
 * into node materials that sway on the GPU (wind.ts) and shade alike under the sun and the sky.
 */
import type { Tree, TreePreset } from "@dgreenheck/ez-tree";
import {
  Box3,
  type BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedMesh,
  type Material,
  Matrix4,
  type Mesh,
  type MeshStandardMaterial,
  Object3D,
  Quaternion,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from "three";
import { BLOSSOM_SIZE, blossomPixels } from "../blossom-pixels.ts";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { swaying } from "./wind.ts";
import {
  treeTransform,
  variantOf,
  type GrownSize,
  type TreeRequest,
  type TreeVariant,
} from "../tree-placement.ts";

interface Grown {
  readonly branches: BufferGeometry;
  readonly leaves: BufferGeometry;
  readonly bark: Material;
  readonly foliage: Material;
  readonly size: GrownSize;
}

const texturesOf = (mesh: Mesh): readonly Texture[] => {
  const material = mesh.material as unknown as Record<string, unknown>;
  return ["map", "normalMap", "roughnessMap", "aoMap"]
    .map((name) => material[name])
    .filter((t): t is Texture => t !== null && typeof t === "object");
};

const loaded = (texture: Texture): boolean => {
  const image = texture.image as { complete?: boolean } | undefined | null;
  return image !== undefined && image !== null && image.complete !== false;
};

/** Waits (frame by frame, two seconds at most) for the package's images to decode. */
const decoded = async (textures: readonly Texture[]): Promise<void> => {
  const until = performance.now() + 2000;
  while (!textures.every(loaded) && performance.now() < until) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  for (const texture of textures) Object.assign(texture, { needsUpdate: true });
};

const sizeOf = (tree: Tree): GrownSize => {
  const box = new Box3().setFromObject(tree);
  const span = box.getSize(new Vector3());
  return { height: box.max.y, width: Math.max(span.x, span.z) };
};

/** How finely trees are grown: the render's full crowns or the live view's lighter ones. */
export type TreeDetail = "render" | "live";

interface Grower {
  readonly Tree: typeof Tree;
  readonly TreePreset: typeof TreePreset;
}

type TreeOptions = Parameters<Tree["loadFromJson"]>[0];

/** The preset with this variant's seed, leaves and detail, grown once (not once per change). */
const shapeOf = (
  tree: Tree,
  presets: Grower["TreePreset"],
  variant: TreeVariant,
  detail: TreeDetail,
) => {
  const preset = (presets as unknown as Record<string, TreeOptions | undefined>)[variant.preset];
  if (preset !== undefined) tree.options.copy(preset);
  const leaves = tree.options.leaves;
  Object.assign(tree.options, { seed: variant.seed });
  if (variant.leaves !== undefined) Object.assign(leaves, { type: variant.leaves });
  const branch = tree.options.branch;
  if (detail === "live" && branch.levels > 1) {
    Object.assign(branch, { levels: branch.levels - 1 });
    Object.assign(leaves, { count: Math.ceil(leaves.count * 2), size: leaves.size * 1.5 });
  }
  tree.generate();
};

const grow = async (grower: Grower, variant: TreeVariant, detail: TreeDetail): Promise<Grown> => {
  const tree = new grower.Tree();
  shapeOf(tree, grower.TreePreset, variant, detail);
  const [barkMaps, leafMaps] = [texturesOf(tree.branchesMesh), texturesOf(tree.leavesMesh)];
  await decoded([...barkMaps, ...leafMaps]);
  const old = [tree.branchesMesh.material, tree.leavesMesh.material].flat();
  const size = sizeOf(tree);
  // Node materials, so the wind (wind.ts) bends branches and leaves alike on the GPU.
  const bark = new MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
  Object.assign(bark, pick(tree.branchesMesh, ["map", "normalMap", "aoMap", "color"]));
  bark.positionNode = swaying(size.height, size.height * 0.03);
  const leaf = tree.leavesMesh.material as MeshStandardMaterial;
  const blossom = variant.blossom === undefined ? undefined : blossomTexture(variant.blossom);
  const foliage = new MeshStandardNodeMaterial({
    map: blossom ?? leaf.map,
    color: blossom === undefined ? leaf.color : new Color(1, 1, 1),
    alphaTest: leaf.alphaTest,
    side: DoubleSide,
    roughness: 0.75,
    metalness: 0,
  });
  foliage.positionNode = swaying(size.height, size.height * 0.03, true);
  old.forEach((m) => {
    m.dispose();
  });
  return {
    branches: tree.branchesMesh.geometry,
    leaves: tree.leavesMesh.geometry,
    bark,
    foliage,
    size,
  };
};

/** The ipês' flower clusters (blossom-pixels.ts) as a texture. */
const blossomTexture = (color: readonly [number, number, number]): Texture => {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: BLOSSOM_SIZE, height: BLOSSOM_SIZE });
  const image = new ImageData(blossomPixels(color), BLOSSOM_SIZE, BLOSSOM_SIZE);
  canvas.getContext("2d")?.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const pick = (mesh: Mesh, names: readonly string[]): Record<string, unknown> => {
  const material = mesh.material as unknown as Record<string, unknown>;
  return Object.fromEntries(
    names
      .filter((n) => material[n] !== null && material[n] !== undefined)
      .map((n) => [n, material[n]]),
  );
};

const matrixOf = (tree: TreeRequest, size: GrownSize): Matrix4 => {
  const { position, turn, scale } = treeTransform(tree, size);
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn);
  return new Matrix4().compose(new Vector3(...position), rotation, new Vector3(...scale));
};

const instanced = (
  geometry: BufferGeometry,
  material: Material,
  matrices: Matrix4[],
): InstancedMesh => {
  const mesh = new InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
};

/** The trees of a scene, grouped by shape; `dispose` frees its instances (shapes are kept). */
export interface TreeSet {
  readonly root: Object3D;
  readonly dispose: () => void;
}

/** Shapes kept at most; the oldest beyond are freed (three uploads them again if still drawn). */
const KEPT_SHAPES = 24;
const SHAPES = new Map<string, Promise<Grown>>();

const shapeFor = (grower: Grower, variant: TreeVariant, detail: TreeDetail): Promise<Grown> => {
  const key = `${variant.key}|${detail}`;
  const found = SHAPES.get(key);
  if (found !== undefined) return found;
  const growing = grow(grower, variant, detail);
  SHAPES.set(key, growing);
  growing.catch(() => SHAPES.delete(key));
  const [oldest] = SHAPES.keys();
  if (SHAPES.size > KEPT_SHAPES && oldest !== undefined) {
    void SHAPES.get(oldest)?.then(disposeGrown);
    SHAPES.delete(oldest);
  }
  return growing;
};

/** Lets the window breathe between two shapes. */
const pause = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

export const growTrees = async (
  trees: readonly TreeRequest[],
  signal: AbortSignal,
  detail: TreeDetail = "render",
): Promise<TreeSet> => {
  const root = new Object3D();
  const groups = new Map<string, { variant: TreeVariant; trees: TreeRequest[] }>();
  for (const tree of trees) {
    const variant = variantOf(tree);
    const group = groups.get(variant.key) ?? { variant, trees: [] };
    group.trees.push(tree);
    groups.set(variant.key, group);
  }
  const meshes: InstancedMesh[] = [];
  // Loaded only when trees are grown: the package makes its textures (DOM images) as it
  // loads, and its 4 MB of inlined images stay out of the app's start.
  const grower = groups.size > 0 ? await import("@dgreenheck/ez-tree") : undefined;
  for (const { variant, trees: copies } of groups.values()) {
    if (signal.aborted || grower === undefined) break;
    const shape = await shapeFor(grower, variant, detail);
    const matrices = copies.map((t) => matrixOf(t, shape.size));
    meshes.push(instanced(shape.branches, shape.bark, matrices));
    meshes.push(instanced(shape.leaves, shape.foliage, matrices));
    await pause();
  }
  // Object3D.add() with nothing complains in the console: a scene without trees adds none.
  if (meshes.length > 0) root.add(...meshes);
  return {
    root,
    dispose: () => {
      meshes.forEach((mesh) => {
        mesh.dispose();
      });
    },
  };
};

const disposeGrown = (shape: Grown): void => {
  shape.branches.dispose();
  shape.leaves.dispose();
  for (const material of [shape.bark, shape.foliage]) {
    const maps = pick({ material } as unknown as Mesh, ["map", "normalMap", "aoMap"]);
    Object.values(maps).forEach((t) => {
      (t as Texture).dispose();
    });
    material.dispose();
  }
};
