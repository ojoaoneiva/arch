/// <reference lib="dom" />
/**
 * Realistic trees (M5C.17, ADR-059) grown by ez-tree (MIT, by Daniel Greenheck): branches as
 * tapered tubes with bark, leaves as textured cards, all generated from a preset and a seed on
 * this machine. Its bark textures are CC0 (Poly Haven, TextureCan) and travel inside the
 * package as data: URIs, so nothing is fetched.
 *
 * Each shape is grown once per render (tree-placement.ts picks it) and drawn as instances, one
 * per tree of that shape: the GPU draws a hundred copies about as fast as one. The package's
 * own materials carry a wind animation for WebGL only; the render takes their textures into
 * physical materials, which shade alike under the sun and the sky.
 */
import type { Tree } from "@dgreenheck/ez-tree";
import {
  Box3,
  type BufferGeometry,
  DoubleSide,
  InstancedMesh,
  type Material,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  type Texture,
  Vector3,
} from "three";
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

type TreeClass = typeof Tree;

const grow = async (Grower: TreeClass, variant: TreeVariant): Promise<Grown> => {
  const tree = new Grower();
  tree.loadPreset(variant.preset);
  if (variant.seed !== tree.options.seed || variant.leaves !== undefined) {
    tree.options.seed = variant.seed;
    if (variant.leaves !== undefined) tree.options.leaves.type = variant.leaves;
    tree.generate();
  }
  const [barkMaps, leafMaps] = [texturesOf(tree.branchesMesh), texturesOf(tree.leavesMesh)];
  await decoded([...barkMaps, ...leafMaps]);
  const old = [tree.branchesMesh.material, tree.leavesMesh.material].flat();
  const bark = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  Object.assign(bark, pick(tree.branchesMesh, ["map", "normalMap", "aoMap", "color"]));
  const leaf = tree.leavesMesh.material as MeshStandardMaterial;
  const foliage = new MeshStandardMaterial({
    map: leaf.map,
    color: leaf.color,
    alphaTest: leaf.alphaTest,
    side: DoubleSide,
    roughness: 0.75,
    metalness: 0,
  });
  const size = sizeOf(tree);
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

const instanced = (geometry: BufferGeometry, material: Material, matrices: Matrix4[]): Object3D => {
  const mesh = new InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
};

/** The trees of the render, grouped by shape; `dispose` frees what they grew. */
export interface TreeSet {
  readonly root: Object3D;
  readonly dispose: () => void;
}

export const growTrees = async (
  trees: readonly TreeRequest[],
  signal: AbortSignal,
): Promise<TreeSet> => {
  const root = new Object3D();
  const groups = new Map<string, { variant: TreeVariant; trees: TreeRequest[] }>();
  for (const tree of trees) {
    const variant = variantOf(tree);
    const group = groups.get(variant.key) ?? { variant, trees: [] };
    group.trees.push(tree);
    groups.set(variant.key, group);
  }
  const grown: Grown[] = [];
  // Loaded only when a render grows trees: the package makes its textures (DOM images) as it
  // loads, and its 4 MB of inlined images stay out of the app's start.
  const { Tree: Grower } =
    groups.size > 0 ? await import("@dgreenheck/ez-tree") : { Tree: undefined };
  for (const { variant, trees: copies } of groups.values()) {
    if (signal.aborted) break;
    if (Grower === undefined) break;
    const shape = await grow(Grower, variant);
    grown.push(shape);
    const matrices = copies.map((t) => matrixOf(t, shape.size));
    root.add(instanced(shape.branches, shape.bark, matrices));
    root.add(instanced(shape.leaves, shape.foliage, matrices));
  }
  return {
    root,
    dispose: () => {
      grown.forEach(disposeGrown);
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
