/**
 * The selection seen in 3D (M5C.3): the selected element's faces turn towards the accent
 * colour and take a surface id of their own, so the edge pass outlines them. Picking skips
 * the skins a click passes through (a room's wall paint, which covers the wall).
 */
import { Color, LineSegments, Mesh, type Group, type Material } from "three";
import type { ElementId } from "@grafita/core";
import { tintTone } from "./tone-material.ts";

/** The accent of the selection (doc 08), mixed into the faces. */
export const SELECTION_COLOR = 0x2f7de1;
const TINT = 0.45;
/** Added to a selected mesh's surface id: the edge pass outlines those in the accent colour. */
export const SELECTED_ID = 64;

interface Selectable {
  readonly mesh: Mesh | LineSegments;
  readonly selected: boolean;
}

const tinted = (material: Material, amount: number): Material => {
  const copy = material.clone();
  if (tintTone(copy, SELECTION_COLOR, amount)) return copy;
  const color = (copy as Material & { color?: Color }).color;
  color?.lerp(new Color(SELECTION_COLOR), amount);
  return copy;
};

const select = ({ mesh, selected }: Selectable): void => {
  const data = mesh.userData;
  const base = data["baseMaterial"] as Material | undefined;
  const id = data["surfaceId"] as number | undefined;
  const shift = id === undefined ? {} : { surfaceId: id + (selected ? SELECTED_ID : -SELECTED_ID) };
  if (selected && base === undefined) {
    const look = tinted(mesh.material as Material, mesh instanceof Mesh ? TINT : 1);
    Object.assign(data, { baseMaterial: mesh.material, ...shift });
    Object.assign(mesh, { material: look });
  } else if (!selected && base !== undefined) {
    (mesh.material as Material).dispose();
    Object.assign(mesh, { material: base });
    Object.assign(data, { baseMaterial: undefined, ...shift });
  }
};

/** Tints what `ids` names and puts every other mesh back as it was built. */
export const applySelection = (group: Group, ids: ReadonlySet<ElementId>): void => {
  for (const child of group.children) {
    const selected = ids.has(child.userData["source"] as ElementId);
    if (child instanceof Mesh || child instanceof LineSegments) select({ mesh: child, selected });
  }
};

/** The meshes a click can hit, in the group's order. */
export const pickable = (group: Group): Mesh[] =>
  group.children.filter((o): o is Mesh => o instanceof Mesh && o.userData["pickThrough"] !== true);
