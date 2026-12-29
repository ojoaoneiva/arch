/** The flat tones put on the scene (M10.19): the light's direction, the foot and a new ink. */
import { LineSegments, Mesh, type Group, type Material } from "three";
import type { Vec3 } from "@grafita/core";
import type { StyleLook } from "../scene/style-look.ts";
import { recolourFigures } from "../scene/figure-cards.ts";
import { LAMP, recolourTone, setToneScene, type ToneScene } from "../scene/tone-material.ts";

/** Every material once: the shared ones, and the copies the selection tinted. */
export const materialsIn = (objects: Group): ReadonlySet<Material> => {
  const found = new Set<Material>();
  for (const child of objects.children) {
    if (!(child instanceof Mesh) || child instanceof LineSegments) continue;
    found.add(child.material as Material);
    const base = child.userData["baseMaterial"] as Material | undefined;
    if (base !== undefined) found.add(base);
  }
  return found;
};

export const setTones = (
  objects: Group,
  look: StyleLook,
  scene: Omit<ToneScene, "sun"> & { readonly sun: Vec3 | undefined },
): void => {
  if (look.tones === undefined) return;
  const placed = { ...scene, sun: scene.sun ?? LAMP };
  for (const material of materialsIn(objects)) setToneScene(material, look, placed);
};

export const recolourScene = (objects: Group, look: StyleLook): void => {
  for (const material of materialsIn(objects)) recolourTone(material, look);
  recolourFigures(objects, look.tones?.figures);
};
