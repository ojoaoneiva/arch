/// <reference lib="dom" />
/**
 * The materials that mirror the scene: water (M11.13) and glass (M11.9). Each mirror draws the
 * scene again, so a set has only as many as its quality allows, for the largest glazed planes
 * and the first pools; the others mirror the sky.
 */
import { type Material, Object3D, type Vector3 } from "three";
import type { Solid, SolidWater } from "@grafita/views";
import { largestPanes, planeOfPane } from "../glass-planes.ts";
import { mirrorTurns, type MirrorTurns } from "../mirror-turns.ts";
import { METRES_PER_MM } from "../realistic-geometry.ts";
import { glassMaterial, windowGlow } from "./glass-material.ts";
import type { MirrorUse } from "./scene-mirror.ts";
import { waterMaterial } from "./water-material.ts";

/** How many waters and glazed planes mirror the scene, and how sharply (1 as the screen). */
export interface MirrorLimits {
  readonly count: number;
  readonly glass: number;
  readonly scale: number;
}
export const NO_MIRRORS: MirrorLimits = { count: 0, glass: 0, scale: 0 };

export interface MirrorMaterials {
  /** Where the mirrors are, to be in the scene with what they mirror. */
  readonly root: Object3D;
  /** The solid's material if it is water or glass. */
  readonly of: (solid: Solid) => Material | undefined;
  /** Turns the panes' mirrors to the camera's side; before each picture. */
  readonly face: (eye: Vector3) => void;
  /** When each mirror is drawn. */
  readonly turns: MirrorTurns;
  /** The warm light of the rooms in the panes at night, where no lamp is modelled. */
  readonly glow: (amount: number) => void;
  readonly dispose: () => void;
}

type Keep = (key: string, make: () => Material) => Material;

const waters = (keep: Keep, root: Object3D, count: number, use: MirrorUse) => {
  let left = count;
  return (water: SolidWater, { mesh }: Solid): Material => {
    const height = (mesh.positions[2] ?? 0) * METRES_PER_MM;
    return keep(`${JSON.stringify(water)}:${height.toFixed(3)}`, () => {
      const mirrors = left > 0 && water.reflection > 0;
      if (mirrors) left -= 1;
      const { material, target } = waterMaterial({
        water,
        height,
        mirror: mirrors ? use : undefined,
      });
      if (target !== undefined) root.add(target);
      return material;
    });
  };
};

export const mirrorMaterials = (
  solids: readonly Solid[],
  limits: MirrorLimits,
): MirrorMaterials => {
  const root = new Object3D();
  const made = new Map<string, Material>();
  const glow = windowGlow();
  const faces: ((eye: Vector3) => void)[] = [];
  const keep: Keep = (key, make) => {
    const found = made.get(key) ?? make();
    made.set(key, found);
    return found;
  };
  const turns = mirrorTurns();
  const use = { scale: limits.scale, turns };
  const water = waters(keep, root, limits.count, use);
  const largest = new Set(largestPanes(solids, limits.glass));
  const glass = (solid: Solid): Material => {
    const plane = largest.size === 0 ? undefined : planeOfPane(solid);
    const mirrored = plane !== undefined && largest.has(plane.key) ? plane : undefined;
    return keep(mirrored?.key ?? "glass", () => {
      const { material, target, face } = glassMaterial(mirrored, use, glow);
      if (target !== undefined) root.add(target);
      faces.push(face);
      return material;
    });
  };
  return {
    root,
    turns,
    of: (solid) => {
      if (solid.water !== undefined) return water(solid.water, solid);
      return solid.material === "glass" ? glass(solid) : undefined;
    },
    face: (eye) => {
      for (const face of faces) face(eye);
    },
    glow: (amount) => {
      glow.value = amount;
    },
    dispose: () => {
      for (const material of made.values()) material.dispose();
    },
  };
};
