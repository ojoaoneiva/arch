/// <reference lib="dom" />
/**
 * Physical materials of the realistic render (M5C.18, ADR-059): the procedural maps of each
 * surface (surface-pixels.ts) on canvases, under the realistic palette's or the finish's colour.
 * One set of maps per recipe and one material per colour, shared by every solid that uses
 * them; all freed together when the render ends.
 */
import {
  CanvasTexture,
  Color,
  DoubleSide,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";
import type { Solid } from "@grafita/views";
import { colorOf } from "../../scene/scene-objects.ts";
import { lookOf } from "../../scene/styles.ts";
import {
  colorPixels,
  heightField,
  normalPixels,
  roughnessPixels,
  TEXTURE_SIZE,
  type SurfaceRecipe,
} from "../surface-pixels.ts";
import { finishRecipe } from "../material-library.ts";
import { GROUND_COLOR, SURFACE_RECIPES } from "../surface-recipes.ts";

interface SurfaceMaps {
  readonly map: Texture;
  readonly roughnessMap: Texture;
  readonly normalMap: Texture;
}

const textureOf = (pixels: Uint8ClampedArray, recipe: SurfaceRecipe, srgb: boolean): Texture => {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const image = new ImageData(new Uint8ClampedArray(pixels), TEXTURE_SIZE, TEXTURE_SIZE);
  canvas.getContext("2d")?.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  // The coordinates are in metres: one texture every `size` metres.
  texture.repeat.set(1 / recipe.size, 1 / recipe.size);
  texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  return texture;
};

interface RecipePixels {
  readonly color: Uint8ClampedArray;
  readonly roughness: Uint8ClampedArray;
  readonly normal: Uint8ClampedArray;
}

/**
 * The pixels of each recipe, made once per session: synthesizing them (noise, normals) is the
 * slow part, and the live view builds its materials again on every cut or quality change.
 */
const PIXELS = new Map<SurfaceRecipe, RecipePixels>();

const pixelsOf = (recipe: SurfaceRecipe): RecipePixels => {
  const found = PIXELS.get(recipe);
  if (found !== undefined) return found;
  const field = heightField(recipe);
  const made = {
    color: colorPixels(field, recipe),
    roughness: roughnessPixels(field, recipe),
    normal: normalPixels(field, recipe),
  };
  PIXELS.set(recipe, made);
  return made;
};

/** The three maps of a recipe. */
export const surfaceMaps = (recipe: SurfaceRecipe): SurfaceMaps => {
  const pixels = pixelsOf(recipe);
  return {
    map: textureOf(pixels.color, recipe, true),
    roughnessMap: textureOf(pixels.roughness, recipe, false),
    normalMap: textureOf(pixels.normal, recipe, false),
  };
};

/** The materials of one render; `dispose` frees them and their maps. */
export interface MaterialSet {
  readonly of: (solid: Solid) => Material;
  readonly ground: (recipe: SurfaceRecipe, color: number) => Material;
  /**
   * Rain and night (M7.5, M7.6): wet surfaces darken and turn glossy (they mirror the sky);
   * at night the glazing glows warm, lit from inside.
   */
  readonly weather: (wetness: number, night: number) => void;
  readonly dispose: () => void;
}

const WINDOW_GLOW = new Color(0xffc27a);

const weathered =
  (materials: ReadonlyMap<string, Material>, bases: ReadonlyMap<Material, Color>) =>
  (wetness: number, night: number): void => {
    materials.forEach((material) => {
      if (material instanceof MeshPhysicalMaterial) {
        material.emissive.copy(WINDOW_GLOW);
        Object.assign(material, { emissiveIntensity: night * 3 });
        return;
      }
      if (!(material instanceof MeshStandardMaterial)) return;
      Object.assign(material, { roughness: 1 - 0.65 * wetness });
      const base = bases.get(material);
      if (base !== undefined) material.color.copy(base).multiplyScalar(1 - 0.35 * wetness);
    });
  };

const glass = (color: Color): Material =>
  new MeshPhysicalMaterial({
    color,
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    opacity: 0.28,
    // Reflects the sky like real glazing; the low opacity lets the inside show.
    ior: 1.5,
    specularIntensity: 1,
    envMapIntensity: 1.2,
    side: DoubleSide,
    depthWrite: false,
  });

type Textured = (recipe: SurfaceRecipe, color: number, key: string) => Material;

/** The material of a solid: glass, a library finish (M7.7) or its own material's surface. */
const materialOf =
  (materials: Map<string, Material>, textured: Textured) =>
  (solid: Solid): Material => {
    // The terrain is a lawn unless a finish says otherwise.
    const lawn = solid.material === "terrain" && solid.color === undefined;
    const color = lawn ? GROUND_COLOR : colorOf("realistic", solid);
    if (solid.material === "glass") {
      const key = `glass:${color.toString()}`;
      const found = materials.get(key) ?? glass(new Color(lookOf("realistic", "glass").color));
      materials.set(key, found);
      return found;
    }
    const base = SURFACE_RECIPES[solid.material];
    if (solid.finish === undefined)
      return textured(base, color, `${solid.material}:${color.toString()}`);
    // A library finish: its own tiles, strips, sheen and relief.
    const recipe = finishRecipe(solid.finish, base);
    return textured(recipe, color, `${JSON.stringify(solid.finish)}:${color.toString()}`);
  };

export const materialSet = (): MaterialSet => {
  const maps = new Map<SurfaceRecipe, SurfaceMaps>();
  const materials = new Map<string, Material>();
  const bases = new Map<Material, Color>();
  const mapsOf = (recipe: SurfaceRecipe): SurfaceMaps => {
    const found = maps.get(recipe) ?? surfaceMaps(recipe);
    maps.set(recipe, found);
    return found;
  };
  const textured = (recipe: SurfaceRecipe, color: number, key: string): Material => {
    const found = materials.get(key);
    if (found !== undefined) return found;
    const material = new MeshStandardMaterial({
      ...mapsOf(recipe),
      color: new Color(color),
      roughness: 1,
      metalness: recipe.metalness ?? 0,
      side: DoubleSide,
    });
    materials.set(key, material);
    bases.set(material, material.color.clone());
    return material;
  };
  return {
    of: materialOf(materials, textured),
    ground: (recipe, color) => textured(recipe, color, `ground:${color.toString()}`),
    weather: weathered(materials, bases),
    dispose: () => {
      materials.forEach((m) => {
        m.dispose();
      });
      maps.forEach((set) => {
        Object.values(set).forEach((texture: Texture) => {
          texture.dispose();
        });
      });
    },
  };
};
