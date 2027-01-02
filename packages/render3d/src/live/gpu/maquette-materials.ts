/// <reference lib="dom" />
/** The physical materials of the paper maquette (M10.16): one for each surface, and acrylic. */
import {
  Color,
  DoubleSide,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  type Material,
  type Texture,
} from "three";
import { surfaceMaps, type MaterialSet } from "../../realistic/gpu/realistic-materials.ts";
import { maquetteSurface, type MaquetteSurface } from "../../realistic/maquette-recipes.ts";
import { mirrorTurns } from "../../realistic/mirror-turns.ts";

const acrylic = (): Material =>
  new MeshPhysicalMaterial({
    color: new Color(0xf2f6f6),
    roughness: 0.06,
    transparent: true,
    opacity: 0.16,
    ior: 1.49,
    envMapIntensity: 1.6,
    side: DoubleSide,
    depthWrite: false,
  });

export const maquetteMaterials = (): MaterialSet => {
  const made = new Map<string, Material>();
  const textures: Texture[] = [];
  const keep = (key: string, create: () => Material): Material => {
    const found = made.get(key) ?? create();
    made.set(key, found);
    return found;
  };
  const cut = ({ recipe, color }: MaquetteSurface): Material => {
    const maps = surfaceMaps(recipe);
    textures.push(maps.map, maps.roughnessMap, maps.normalMap);
    return new MeshStandardMaterial({
      ...maps,
      color: new Color(color),
      roughness: 1,
      metalness: 0,
      side: DoubleSide,
    });
  };
  return {
    of: (solid) => {
      const surface = maquetteSurface(solid);
      if (surface === undefined) return keep("acrylic", acrylic);
      return keep(surface.name, () => cut(surface));
    },
    // Cloth: a shine at a low angle would draw a horizon behind the maquette.
    ground: (_, color) =>
      keep(
        "ground",
        () => new MeshLambertMaterial({ color: new Color(color), envMapIntensity: 0 }),
      ),
    // Indoors: neither rain nor night.
    weather: () => undefined,
    lit: () => undefined,
    mirrors: { root: new Object3D(), face: () => undefined, turns: mirrorTurns() },
    ready: () => Promise.resolve(),
    dispose: () => {
      made.forEach((material) => {
        material.dispose();
      });
      textures.forEach((texture) => {
        texture.dispose();
      });
    },
  };
};
