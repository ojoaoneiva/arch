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
import type { LightSwitch } from "@grafita/core";
import { materialEntry } from "@grafita/content";
import type { Solid } from "@grafita/views";
import { libraryMaterials, type LibraryMaterials } from "../../library/gpu/library-materials.ts";
import { projectMaterial } from "../../library/project-materials.ts";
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
   * at night the lamps glow, and the glazing too where no lamp lights the inside.
   */
  readonly weather: (wetness: number, night: number) => void;
  /** Whether real lamps light the inside: then the glazing needs no glow at night. */
  readonly lit: (lamps: boolean) => void;
  /** Resolves when the content library's images it uses have loaded (M8). */
  readonly ready: () => Promise<void>;
  readonly dispose: () => void;
}

const WINDOW_GLOW = new Color(0xffc27a);
/** How much brighter than white a lamp's face is: enough for the bloom around it. */
const LAMP_GLOW = 6;

/** A lamp's face: white by day, its own light's colour when on (M11.6). */
const lampOf = (solid: Solid): Material => {
  const color = new Color().setRGB(...(solid.color ?? [1, 1, 1]), SRGBColorSpace);
  const material = new MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6, emissive: color });
  Object.assign(material.userData, { lamp: solid.lamp });
  return material;
};

const weathered =
  (
    materials: ReadonlyMap<string, Material>,
    bases: ReadonlyMap<Material, Color>,
    inside: { readonly lit: boolean },
  ) =>
  (wetness: number, night: number): void => {
    materials.forEach((material) => {
      if (material instanceof MeshPhysicalMaterial) {
        material.emissive.copy(WINDOW_GLOW);
        Object.assign(material, { emissiveIntensity: inside.lit ? 0 : night * 3 });
        return;
      }
      const lamp = material.userData["lamp"] as LightSwitch | undefined;
      if (lamp !== undefined) {
        const on = { auto: night, on: 1, off: 0 }[lamp];
        Object.assign(material, { emissiveIntensity: LAMP_GLOW * on });
        return;
      }
      if (!(material instanceof MeshStandardMaterial)) return;
      // Where a map holds the roughness (factor 1); a mirror keeps its own.
      if (material.roughnessMap !== null)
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

/** A content library material (M8), kept with the others so rain and night reach it too. */
const libraryOf = (
  materials: Map<string, Material>,
  bases: Map<Material, Color>,
  library: LibraryMaterials,
  id: string | undefined,
): Material | undefined => {
  if (id === undefined) return undefined;
  const entry = materialEntry(id) ?? projectMaterial(id);
  if (entry === undefined) return undefined;
  const material = library.of(entry);
  if (!materials.has(`library:${entry.id}`) && material instanceof MeshStandardMaterial)
    bases.set(material, material.color.clone());
  materials.set(`library:${entry.id}`, material);
  return material;
};

/** The material of a solid: glass, a library finish (M7.7) or its own material's surface. */
const materialOf =
  (
    materials: Map<string, Material>,
    textured: Textured,
    library: (id?: string) => Material | undefined,
  ) =>
  (solid: Solid): Material => {
    if (solid.lamp !== undefined) {
      const key = `lamp:${solid.lamp}:${String(solid.color)}`;
      const found = materials.get(key) ?? lampOf(solid);
      materials.set(key, found);
      return found;
    }
    const fromLibrary = library(solid.finish?.texture);
    if (fromLibrary !== undefined) return fromLibrary;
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
  const inside = { lit: false };
  const library = libraryMaterials();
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
    of: materialOf(materials, textured, (id) => libraryOf(materials, bases, library, id)),
    ground: (recipe, color) => textured(recipe, color, `ground:${color.toString()}`),
    weather: weathered(materials, bases, inside),
    lit: (lamps) => {
      inside.lit = lamps;
    },
    ready: library.ready,
    dispose: () => {
      library.dispose();
      materials.forEach((m, key) => {
        if (!key.startsWith("library:")) m.dispose();
      });
      maps.forEach((set) => {
        Object.values(set).forEach((texture: Texture) => {
          texture.dispose();
        });
      });
    },
  };
};
