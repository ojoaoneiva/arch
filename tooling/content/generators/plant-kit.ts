/**
 * Shared pieces of the plants made from the author's images (M9): the leaf and bark materials,
 * a tube textured with a strip of a scan (a petiole, a prop root), a plain colour, and loading a
 * plant's images once per run.
 */
import type { Pixels } from "../codecs.ts";
import { normalsOf, type AtlasRect } from "./frond-atlas.ts";
import { tube, type Builder, type TubeGrain, type V3 } from "./mesh-builder.ts";
import type { MaterialSpec } from "./plant-document.ts";
import { bleedFrom } from "./scan-regions.ts";

/** A plant's leaf atlas as a cut-out, double-sided material (the app lights it through). */
export const leafMaterial = (name: string, atlas: Pixels, roughness = 0.6): MaterialSpec => ({
  name: `${name}-leaves`,
  color: atlas,
  roughness,
  cutout: true,
});

/** A tiling bark with a normal map from its brightness. */
export const barkMaterial = (name: string, bark: Pixels, strength = 6): MaterialSpec => ({
  name: `${name}-bark`,
  color: bark,
  normal: normalsOf(bark, strength),
  roughness: 0.9,
});

/** A small texture of one colour (fruit, a crownshaft). */
export const flat = (colour: readonly [number, number, number]): Pixels => ({
  width: 4,
  height: 4,
  data: new Uint8ClampedArray(64).map((_, i) => (i % 4 === 3 ? 255 : (colour[i % 4] ?? 0) * 255)),
});

/** The atlas with the leaf colours spread into its gaps, for the GPU's smaller copies. */
export const bledAtlas = (atlas: Pixels): Pixels =>
  bleedFrom(
    atlas,
    Uint8Array.from({ length: atlas.width * atlas.height }, (_, p) =>
      (atlas.data[p * 4 + 3] ?? 0) >= 128 ? 1 : 0,
    ),
  );

/** A tube textured with the middle `strip` of a scan's rect (u across, repeating along v). */
export const stripTube = (
  b: Builder,
  path: readonly V3[],
  radius: (t: number) => number,
  { rect, strip, grain }: { rect: AtlasRect; strip: number; grain: TubeGrain },
): void => {
  const [u0, u1] = [0.5 - strip / 2, 0.5 + strip / 2].map((f) => rect.u0 + f * (rect.u1 - rect.u0));
  const mapped: Builder = {
    ...b,
    vertex: (p, n, u, v) =>
      b.vertex(
        p,
        n,
        (u0 ?? 0) + u * ((u1 ?? 0) - (u0 ?? 0)),
        rect.v1 - (((v % 1) + 1) % 1) * (rect.v1 - rect.v0),
      ),
  };
  tube(mapped, path, radius, grain);
};

/** `make` run once, its promise shared by every later call. */
export const once = <T>(make: () => Promise<T>): (() => Promise<T>) => {
  let made: Promise<T> | undefined;
  return () => {
    made ??= make();
    return made;
  };
};
