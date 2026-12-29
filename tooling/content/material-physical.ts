/**
 * Materials without fetched textures (M8): paint colours that reuse another entry's maps
 * under their own tint, and glass, which is physical (transmission, index of refraction,
 * tint, roughness). The fluted glass's ribs are a normal map the pipeline draws: vertical
 * flutes, each a half cylinder, so its slope goes from -1 to 1 across the flute.
 */
import type { CatalogMaterial, MapFile } from "../../packages/content/src/catalog-schema.ts";
import { encodeWebp } from "./codecs.ts";
import { base, writePublic } from "./material-build.ts";
import type { MaterialSource } from "./sources/source-types.ts";

const OWN = { name: "grafita", asset: "", authors: [], license: "own" } as const;

/** A paint colour: the shared entry's maps and averages, coloured by the tint. */
export const sharedMaterial = (
  source: MaterialSource,
  shared: CatalogMaterial,
): CatalogMaterial => {
  const tint = source.tint ?? [1, 1, 1];
  return {
    ...base(source),
    source: shared.source,
    size: shared.size,
    maps: shared.maps,
    has: shared.has,
    color: [0, 1, 2].map(
      (i) => Math.round((shared.color[i] ?? 1) * (tint[i] ?? 1) * 1000) / 1000,
    ) as [number, number, number],
    roughness: shared.roughness,
    metalness: shared.metalness,
    bytes: 0,
  };
};

const FLUTES = 8;
const SIZE = 256;

/** The normal map of vertical flutes (OpenGL convention), `FLUTES` across the texture. */
export const flutePixels = (): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let x = 0; x < SIZE; x += 1) {
    // Position across the flute, -1 at one edge to 1 at the other; the slope of a half
    // cylinder there is t / sqrt(1 - t²), tamed so the edges do not turn edge-on.
    const t = ((((x + 0.5) / SIZE) * FLUTES * 2) % 2) - 1;
    const slope = (0.8 * t) / Math.sqrt(1 - 0.64 * t * t);
    const length = Math.hypot(slope, 1);
    const [nx, nz] = [-slope / length, 1 / length];
    for (let y = 0; y < SIZE; y += 1) {
      const at = (y * SIZE + x) * 4;
      data[at] = Math.round((nx * 0.5 + 0.5) * 255);
      data[at + 1] = 128;
      data[at + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[at + 3] = 255;
    }
  }
  return data;
};

const fluteMap = async (id: string): Promise<MapFile> => {
  const file = `content/materials/${id}/normal.webp`;
  const bytes = await encodeWebp(
    { width: SIZE, height: SIZE, data: flutePixels() },
    { quality: 90 },
  );
  return { file, bytes: writePublic(file, bytes), pixels: SIZE };
};

/** Glass or mirror: physical values, and the flutes' normal map where asked. */
export const physicalMaterial = async (source: MaterialSource): Promise<CatalogMaterial> => {
  const p = source.physical;
  if (p === undefined) throw new Error(`${source.id} is not physical`);
  const normal = source.generated === "flutes" ? await fluteMap(source.id) : undefined;
  const size = source.size ?? 1;
  return {
    ...base(source),
    source: { ...OWN, asset: source.id, authors: [] },
    size: [size, size],
    maps: normal === undefined ? {} : { normal },
    has: { ao: false, metalness: (p.metalness ?? 0) > 0, height: false },
    color: [...p.tint] as [number, number, number],
    roughness: p.roughness,
    metalness: p.metalness ?? 0,
    physical: {
      transmission: p.transmission,
      ior: p.ior,
      thickness: p.thickness,
      tint: [...p.tint] as [number, number, number],
    },
    bytes: normal?.bytes ?? 0,
  };
};
