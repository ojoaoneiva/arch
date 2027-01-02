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
  MeshStandardMaterial,
  type Material,
} from "three";
import type { FigureCard, Solid } from "@grafita/views";
import type { MonochromeInk } from "@grafita/core";
import { addFigures, disposeFigures } from "./figure-cards.ts";
import { createToneMaterial } from "./tone-material.ts";
import { EDGE_ANGLE_DEG, lookOf, styleLook, type Style3d } from "./styles.ts";

export const geometryOf = (solid: Solid): BufferGeometry => {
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

/** A finish's sRGB colour as the hex the material takes; the style's own when none, or when
 * the style keeps its own palette (the grey and the models). */
export const colorOf = (style: Style3d, solid: Solid): number => {
  const look = lookOf(style, solid.material);
  if (!styleLook(style).finishes || solid.color === undefined) return look.color;
  const [r, g, b] = solid.color.map((c) => Math.round(Math.min(Math.max(c, 0), 1) * 255));
  return ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0);
};

/** How much of what lies outside the block being edited still shows (M10.10). */
export const FADED = 0.12;
/** And of what a view shows, while what it hides is being shown (M11.5). */
const VEILED = 0.3;
/** What a view hides, while it is being shown. */
export const REVEALED_COLOR = 0xc2267a;

/** How much of the solid's own opacity is left. */
const shareOf = ({ faded, veiled }: Solid): number => {
  if (faded === true) return FADED;
  return veiled === true ? VEILED : 1;
};
const ghostly = (solid: Solid): boolean => shareOf(solid) < 1;

const litMaterial = (style: Style3d, solid: Solid): Material => {
  const look = lookOf(style, solid.material);
  const push = depthPush(solid.material);
  const opacity = look.opacity * shareOf(solid);
  const common = {
    color: solid.revealed === true ? REVEALED_COLOR : colorOf(style, solid),
    transparent: opacity < 1,
    opacity,
    depthWrite: !ghostly(solid),
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: push,
    polygonOffsetUnits: push,
    // One tone per face: the meshes share vertices between faces, and smoothed normals made
    // boxes look rounded (M5C.5).
    flatShading: true,
  };
  const surface = styleLook(style).surface;
  if (surface === "standard")
    return new MeshStandardMaterial({ ...common, roughness: look.roughness ?? 0.85, metalness: 0 });
  return new MeshLambertMaterial(common);
};

type MaterialOf = (solid: Solid) => Material;

/**
 * The material each solid takes. A flat-tone style has one for each kind of solid, shared: they
 * differ only in colours, and a new ink changes them in place (M10.28).
 */
const materialsOf = (style: Style3d, ink: MonochromeInk | undefined): MaterialOf => {
  const { tones, palette } = styleLook(style, ink);
  if (tones === undefined) return (solid) => litMaterial(style, solid);
  const made = new Map<string, Material>();
  return ({ material, faded }) => {
    const key = `${material}:${String(faded === true)}`;
    const opacity = palette[material].opacity * (faded === true ? FADED : 1);
    const known =
      made.get(key) ??
      createToneMaterial(tones, {
        material,
        opacity,
        depthPush: depthPush(material),
        depthWrite: faded !== true,
      });
    made.set(key, known);
    return known;
  };
};

const SOLID_MATERIALS: readonly Solid["material"][] = [
  "wall",
  "slab",
  "floor",
  "ceiling",
  "glass",
  "frame",
  "furniture",
  "structure",
  "terrain",
  "vegetation",
  "water",
];

/** The id the edge pass tells materials apart by (1 and up; 0 is the background). */
export const surfaceIdOf = (material: Solid["material"]): number =>
  SOLID_MATERIALS.indexOf(material) + 1;

interface Drawn {
  readonly geometry: BufferGeometry;
  readonly material: Material;
}

const meshOf = (solid: Solid, drawn: Drawn, style: Style3d): Mesh => {
  const mesh = new Mesh(drawn.geometry, drawn.material);
  Object.assign(mesh.userData, {
    source: solid.source,
    level: solid.level,
    push: depthPush(solid.material),
    // A material the style leaves out (the wooden model's glass) is neither seen nor hit.
    // What lies outside the block being edited is seen, not hit (M10.10).
    pickThrough:
      solid.pickThrough === true ||
      solid.faded === true ||
      lookOf(style, solid.material).opacity === 0,
    // The terrain and the water are surfaces, not closed solids: the cut fill cannot count through it.
    open: solid.material === "terrain" || solid.material === "water",
  });
  // Glass and finish skins leave the surface pass: their edges are those of what is behind.
  if (solid.material !== "glass" && solid.skin !== true && !ghostly(solid))
    mesh.userData["surfaceId"] = surfaceIdOf(solid.material);
  mesh.castShadow = solid.material !== "glass" && !ghostly(solid);
  mesh.receiveShadow = true;
  // A hidden mesh is still hit by the ray (the wooden model's open windows).
  mesh.visible = lookOf(style, solid.material).opacity > 0;
  return mesh;
};

export interface SceneExtras {
  readonly ink?: MonochromeInk | undefined;
  /** Plants and people drawn as flat figures, in the styles that have them (M10.26). */
  readonly cards?: readonly FigureCard[] | undefined;
}

/** The furniture's lines while the cut plane is on (Ref3D). */
const GHOST_COLOR = 0xb4b9ba;

/**
 * A group with one mesh per solid, keeping the element for picking. The edges come from the edge
 * pass (M5C.4), so walls of one material that meet show no joint; only furniture keeps an edge
 * set of its own, for the cut view.
 */
export const buildSceneObjects = (
  solids: readonly Solid[],
  style: Style3d,
  { ink, cards = [] }: SceneExtras = {},
): Group => {
  const group = new Group();
  const materialOf = materialsOf(style, ink);
  const ghostMaterial = new LineBasicMaterial({ color: GHOST_COLOR });
  for (const solid of solids) {
    if (solid.mesh.indices.length === 0) continue;
    const geometry = geometryOf(solid);
    const mesh = meshOf(solid, { geometry, material: materialOf(solid) }, style);
    group.add(mesh);
    if (solid.material !== "furniture") continue;
    // Furniture seen through a cut is drawn in thin light-grey lines (M5C.6, cut-view.ts).
    const edges = new LineSegments(new EdgesGeometry(geometry, EDGE_ANGLE_DEG), ghostMaterial);
    Object.assign(edges, { visible: false });
    Object.assign(edges.userData, { source: solid.source, ghostOf: solid.source });
    mesh.userData["ghosted"] = true;
    group.add(edges);
  }
  addFigures(group, cards, styleLook(style, ink).tones?.figures);
  return group;
};

/** Frees the GPU resources of a group built by buildSceneObjects. */
export const disposeSceneObjects = (group: Group): void => {
  disposeFigures(group);
  const materials = new Set<Material>();
  group.traverse((object) => {
    if (object instanceof Mesh || object instanceof LineSegments) {
      const drawn = object as { geometry: BufferGeometry; material: Material | Material[] };
      drawn.geometry.dispose();
      const material = drawn.material;
      for (const m of Array.isArray(material) ? material : [material]) materials.add(m);
      const base = object.userData["baseMaterial"] as Material | undefined;
      if (base !== undefined) materials.add(base);
    }
  });
  for (const material of materials) material.dispose();
};
