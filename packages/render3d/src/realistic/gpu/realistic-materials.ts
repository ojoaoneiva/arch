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

/** The three maps of a recipe. */
export const surfaceMaps = (recipe: SurfaceRecipe): SurfaceMaps => {
  const field = heightField(recipe);
  return {
    map: textureOf(colorPixels(field, recipe), recipe, true),
    roughnessMap: textureOf(roughnessPixels(field, recipe), recipe, false),
    normalMap: textureOf(normalPixels(field, recipe), recipe, false),
  };
};

/** The materials of one render; `dispose` frees them and their maps. */
export interface MaterialSet {
  readonly of: (solid: Solid) => Material;
  readonly ground: (recipe: SurfaceRecipe, color: number) => Material;
  readonly dispose: () => void;
}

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

export const materialSet = (): MaterialSet => {
  const maps = new Map<SurfaceRecipe, SurfaceMaps>();
  const materials = new Map<string, Material>();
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
    return material;
  };
  return {
    of: (solid) => {
      // The terrain is a lawn unless a finish says otherwise.
      const lawn = solid.material === "terrain" && solid.color === undefined;
      const color = lawn ? GROUND_COLOR : colorOf("realistic", solid);
      if (solid.material === "glass") {
        const key = `glass:${color.toString()}`;
        const found = materials.get(key) ?? glass(new Color(lookOf("realistic", "glass").color));
        materials.set(key, found);
        return found;
      }
      const key = `${solid.material}:${color.toString()}`;
      return textured(SURFACE_RECIPES[solid.material], color, key);
    },
    ground: (recipe, color) => textured(recipe, color, `ground:${color.toString()}`),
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
