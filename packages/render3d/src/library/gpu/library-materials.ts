/// <reference lib="dom" />
/**
 * The content library's PBR materials (M8, ADR-062) in the realistic views: the catalog's maps
 * (colour in sRGB; normal in the OpenGL convention, three's own; ORM with ambient occlusion in
 * red, roughness in green and metalness in blue, the glTF packing) on a standard material, or
 * the physical values of glass and mirrors.
 *
 * Textures are loaded once per session and shared by every material and every rebuild of the
 * live view (a cut or a quality change builds the materials again, not the images); each
 * counts its users and is freed when the last one lets it go. `ready` resolves when the images
 * a set asked for have arrived, so a render never starts with a blank floor.
 */
import {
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
import type { CatalogMaterial, MapFile } from "@grafita/content";
import { bitmapTexture, closeImage } from "./bitmap-images.ts";

interface Shared {
  readonly texture: Texture;
  readonly loaded: Promise<void>;
  users: number;
}

const TEXTURES = new Map<string, Shared>();

const share = (map: MapFile, size: CatalogMaterial["size"], srgb: boolean): Shared => {
  const found = TEXTURES.get(map.file);
  if (found !== undefined) {
    found.users += 1;
    return found;
  }
  const { texture, loaded } = bitmapTexture(map.file);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  // The surfaces' coordinates are in metres: one copy of the maps every `size` metres.
  texture.repeat.set(1 / size[0], 1 / size[1]);
  texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  const shared = { texture, loaded, users: 1 };
  TEXTURES.set(map.file, shared);
  return shared;
};

const release = (file: string): void => {
  const found = TEXTURES.get(file);
  if (found === undefined) return;
  found.users -= 1;
  if (found.users > 0) return;
  closeImage(found.texture);
  found.texture.dispose();
  TEXTURES.delete(file);
};

const srgbColor = (rgb: readonly [number, number, number]): Color =>
  new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);

/**
 * Glass and mirrors: physical values and, for fluted glass, its ribs' normal map (glazing reads
 * through its opacity, as the realistic glass of M5C.18).
 */
const physical = (entry: CatalogMaterial, normalMap: Texture | null): Material => {
  const glass = entry.physical;
  if (glass === undefined || glass.transmission === 0)
    return new MeshStandardMaterial({
      color: srgbColor(entry.color),
      roughness: entry.roughness,
      metalness: entry.metalness,
      normalMap,
    });
  return new MeshPhysicalMaterial({
    normalMap,
    color: srgbColor(glass.tint),
    roughness: entry.roughness,
    metalness: 0,
    transparent: true,
    opacity: 1 - 0.72 * glass.transmission,
    ior: glass.ior,
    specularIntensity: 1,
    side: DoubleSide,
    depthWrite: false,
  });
};

/**
 * What the ORM map drives: roughness always, occlusion and metalness where they hold data; the
 * catalog's values where there is no map.
 */
const ormOf = (entry: CatalogMaterial, orm: Texture | null) => ({
  roughnessMap: orm,
  aoMap: entry.has.ao ? orm : null,
  metalnessMap: entry.has.metalness ? orm : null,
  roughness: orm === null ? entry.roughness : 1,
  metalness: entry.has.metalness ? 1 : entry.metalness,
});

/** The materials of one view; `dispose` lets their textures go. */
export interface LibraryMaterials {
  readonly of: (entry: CatalogMaterial) => Material;
  readonly ready: () => Promise<void>;
  readonly dispose: () => void;
}

export const libraryMaterials = (): LibraryMaterials => {
  const made = new Map<string, Material>();
  const used: string[] = [];
  const waits: Promise<void>[] = [];
  const texture = (entry: CatalogMaterial, map: MapFile | undefined, srgb: boolean) => {
    if (map === undefined) return undefined;
    const shared = share(map, entry.size, srgb);
    used.push(map.file);
    waits.push(shared.loaded);
    return shared.texture;
  };
  const textured = (entry: CatalogMaterial): Material => {
    const orm = texture(entry, entry.maps.orm, false) ?? null;
    return new MeshStandardMaterial({
      map: texture(entry, entry.maps.color, true) ?? null,
      normalMap: texture(entry, entry.maps.normal, false) ?? null,
      ...ormOf(entry, orm),
      color: entry.tint === undefined ? new Color(1, 1, 1) : srgbColor(entry.tint),
      side: DoubleSide,
    });
  };
  return {
    of: (entry) => {
      const found = made.get(entry.id);
      if (found !== undefined) return found;
      const material =
        entry.maps.color === undefined
          ? physical(entry, texture(entry, entry.maps.normal, false) ?? null)
          : textured(entry);
      made.set(entry.id, material);
      return material;
    },
    ready: async () => {
      await Promise.all(waits);
    },
    dispose: () => {
      made.forEach((m) => {
        m.dispose();
      });
      used.splice(0).forEach(release);
      made.clear();
    },
  };
};
