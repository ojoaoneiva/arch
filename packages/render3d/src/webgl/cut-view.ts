/// <reference lib="dom" />
/**
 * The cut plane put on the scene (M5C.6, ADR-057): every material is clipped by it, the cut
 * faces fill in (cut-caps.ts), and in the grey style the building lightens to white and the
 * furniture turns into thin light-grey lines, as on Ref3D.
 */
import type { Group } from "three";
import { Color, Mesh, Plane, Vector3, type Material } from "three";
import type { ElementId } from "@grafita/core";
import type { CutPlane } from "../scene/cut-plane.ts";
import type { Sphere } from "../scene/camera-math.ts";
import { clipFigures } from "../scene/figure-cards.ts";
import { applySelection } from "../scene/selection-look.ts";
import { clearCaps, fillCaps } from "./cut-caps.ts";

/** How far the grey style's faces go towards white while cut. */
const LIGHTEN = 0.7;
const WHITE = new Color(0xffffff);

export const planeOf = (cut: CutPlane | undefined): Plane | undefined =>
  cut === undefined
    ? undefined
    : new Plane(new Vector3(cut.normal.x, cut.normal.y, cut.normal.z), cut.constant);

const materialsOf = (object: { userData: Record<string, unknown> } & object): Material[] => {
  const own = (object as { material?: Material | Material[] }).material;
  const base = object.userData["baseMaterial"] as Material | undefined;
  const list = own === undefined ? [] : [own].flat();
  return base === undefined ? list : [...list, base];
};

const lighten = (material: Material, on: boolean): void => {
  const color = (material as Material & { color?: Color }).color;
  if (color === undefined) return;
  const data = material.userData as { baseColor?: number };
  data.baseColor ??= color.getHex();
  color.setHex(data.baseColor);
  if (on) color.lerp(WHITE, LIGHTEN);
};

export interface CutScene {
  readonly objects: Group;
  readonly caps: Group;
  readonly sphere: Sphere;
  /** The cut faces' colour. */
  readonly cap: number;
  /** Whether the style draws the cut building white with furniture in lines (grey). */
  readonly ghost: boolean;
}

/** Clips the scene by `plane` (none takes the cut away) and fills the cut faces. */
const applyCut = (scene: CutScene, plane: Plane | undefined): void => {
  const planes = plane === undefined ? null : [plane];
  const ghost = scene.ghost && plane !== undefined;
  for (const child of scene.objects.children) {
    for (const material of materialsOf(child)) {
      // The removed side casts no shadow either (M11.1).
      Object.assign(material, { clippingPlanes: planes, clipShadows: planes !== null });
      if (child instanceof Mesh) lighten(material, ghost);
    }
    if (child.userData["ghostOf"] !== undefined) Object.assign(child, { visible: ghost });
    else if (child.userData["ghosted"] === true) Object.assign(child, { visible: !ghost });
  }
  clipFigures(scene.objects, planes);
  if (plane === undefined) clearCaps(scene.caps);
  else fillCaps(scene.caps, scene.objects, plane, { sphere: scene.sphere, color: scene.cap });
};

/**
 * The cut writes on each mesh's own material and the selection swaps it for a tinted copy, so the
 * cut goes first and the tint last. The other way round the cut gave the copy its plain colour
 * back, and in grey the selection did not show (M10.5).
 */
export const showCutAndSelection = (
  scene: CutScene,
  shown: { readonly plane: Plane | undefined; readonly selection: ReadonlySet<ElementId> },
): void => {
  applySelection(scene.objects, new Set());
  applyCut(scene, shown.plane);
  applySelection(scene.objects, shown.selection);
};
