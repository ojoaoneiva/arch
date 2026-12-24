/**
 * Three.js objects from derived solids (rule 1: nothing here is model data). Each solid becomes
 * a mesh and its edges; the mesh keeps the element id for picking. Geometry is in model
 * millimetres with Z up, the same axes as the plan.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshLambertMaterial,
  type Material,
} from "three";
import type { Solid } from "@grafita/views";
import { EDGE_ANGLE_DEG, EDGE_COLOR, lookOf, type Style3d } from "./styles.ts";

const geometryOf = (solid: Solid): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(solid.mesh.positions), 3));
  geometry.setIndex([...solid.mesh.indices]);
  geometry.computeVertexNormals();
  return geometry;
};

/**
 * How far each surface is pushed back in depth, so its edges draw on top of it. A slab is
 * pushed further (M5B.6): a floor finish shares the slab's top face, and two faces at the same
 * depth flicker; the finish, nearer in depth, is the one seen.
 */
const depthPush = (material: Solid["material"]): number => (material === "slab" ? 4 : 1);

/** A finish's sRGB colour as the hex the material takes; the style's own when none or not shaded. */
export const colorOf = (style: Style3d, solid: Solid): number => {
  const look = lookOf(style, solid.material);
  if (style !== "shaded" || solid.color === undefined) return look.color;
  const [r, g, b] = solid.color.map((c) => Math.round(Math.min(Math.max(c, 0), 1) * 255));
  return ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0);
};

const surfaceMaterial = (style: Style3d, solid: Solid): Material => {
  const look = lookOf(style, solid.material);
  const push = depthPush(solid.material);
  return new MeshLambertMaterial({
    color: colorOf(style, solid),
    transparent: look.opacity < 1,
    opacity: look.opacity,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: push,
    polygonOffsetUnits: push,
  });
};

/** A group with one mesh (unless wireframe) and one edge set per solid. */
export const buildSceneObjects = (solids: readonly Solid[], style: Style3d): Group => {
  const group = new Group();
  const edgeMaterial = new LineBasicMaterial({ color: EDGE_COLOR });
  for (const solid of solids) {
    if (solid.mesh.indices.length === 0) continue;
    const geometry = geometryOf(solid);
    if (style !== "wireframe") {
      const mesh = new Mesh(geometry, surfaceMaterial(style, solid));
      mesh.userData["source"] = solid.source;
      mesh.castShadow = solid.material !== "glass";
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    const edges = new LineSegments(new EdgesGeometry(geometry, EDGE_ANGLE_DEG), edgeMaterial);
    edges.userData["source"] = solid.source;
    group.add(edges);
  }
  return group;
};

/** Frees the GPU resources of a group built by buildSceneObjects. */
export const disposeSceneObjects = (group: Group): void => {
  const materials = new Set<Material>();
  group.traverse((object) => {
    if (object instanceof Mesh || object instanceof LineSegments) {
      const drawn = object as { geometry: BufferGeometry; material: Material | Material[] };
      drawn.geometry.dispose();
      const material = drawn.material;
      for (const m of Array.isArray(material) ? material : [material]) materials.add(m);
    }
  });
  for (const material of materials) material.dispose();
};
