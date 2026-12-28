/**
 * The broadleaf trees (M9), grown by branching.ts from the author's twig and bark images: each
 * species has its crown shape, bark and twig scans, and three variants (young, mature, old).
 *
 * - Ficus microcarpa: short thick trunk, dense broad dome, smooth grey bark; the old one's trunk
 *   is a mass of fused aerial roots (the roots image).
 * - Tipuana tipu: tall clear trunk, wide flat-topped umbrella of fine compound leaves; fissured
 *   dark bark when old, smoother when young.
 * - Olive (Olea europaea): low, twisted, often several stems; small silvery crown, fruit on some
 *   twigs.
 * - English oak (Quercus robur): stout trunk, broad irregular dome, deeply fissured bark, acorns
 *   on some twigs.
 *
 * Sizes from the species' typical heights and spreads (VERIFICAR against a botanical source
 * before the values are quoted anywhere). Metres, Y up (glTF).
 */
import { growTree, type TreeSpec } from "./branching.ts";
import { builder, random, type V3 } from "./mesh-builder.ts";
import { packAtlas } from "./scan-atlas.ts";
import { barkMaterial, bledAtlas, leafMaterial, once } from "./plant-kit.ts";
import type { PlantPart } from "./plant-document.ts";
import { leafScans, texture } from "./scan-load.ts";

interface Species {
  readonly name: string;
  readonly twigs: readonly string[];
  /** Bark image of each variant. */
  readonly barks: readonly string[];
  readonly variants: readonly (readonly TreeSpec[])[];
}

type Shape = Omit<TreeSpec, "base" | "azimuth" | "lean"> & { lean?: number };

const at = (shape: Shape, base: V3 = [0, 0, 0], azimuth = 0.7): TreeSpec => ({
  lean: 0,
  ...shape,
  base,
  azimuth,
});

const FICUS: Species = {
  name: "ficus",
  twigs: ["twig-a.jpg", "twig-b.jpg", "twig-new.jpg"],
  barks: ["bark.jpg", "bark.jpg", "roots.jpg"],
  variants: [
    [
      at({
        clear: 1.4,
        crown: { radius: 2.4, height: 3.2 },
        trunkRadius: 0.12,
        forks: [5, 3, 3],
        rise: [0.5, 1.1],
        spread: 0.6,
        gnarl: 0.08,
        leaves: { count: 630, size: 0.55 },
      }),
    ],
    [
      at({
        clear: 2.2,
        crown: { radius: 5, height: 5.5 },
        trunkRadius: 0.32,
        forks: [7, 4, 3],
        rise: [0.35, 1],
        spread: 0.65,
        gnarl: 0.1,
        leaves: { count: 1950, size: 0.7 },
      }),
    ],
    [
      at({
        clear: 2.6,
        crown: { radius: 7, height: 6.5 },
        trunkRadius: 0.6,
        forks: [8, 4, 4],
        rise: [0.25, 0.9],
        spread: 0.7,
        gnarl: 0.12,
        leaves: { count: 3000, size: 0.8 },
      }),
    ],
  ],
};

const TIPUANA: Species = {
  name: "tipuana",
  twigs: ["twig-a.jpg", "twig-b.jpg", "twig-light.jpg"],
  barks: ["bark-young.jpg", "bark-old.jpg", "bark-old.jpg"],
  variants: [
    [
      at({
        clear: 2.5,
        crown: { radius: 3, height: 3.5 },
        trunkRadius: 0.13,
        forks: [5, 3, 3],
        rise: [0.45, 1.1],
        spread: 0.6,
        gnarl: 0.06,
        leaves: { count: 750, size: 0.6 },
      }),
    ],
    [
      at({
        clear: 4,
        crown: { radius: 6.5, height: 5 },
        trunkRadius: 0.35,
        forks: [6, 4, 3],
        rise: [0.3, 0.8],
        spread: 0.6,
        gnarl: 0.08,
        leaves: { count: 2100, size: 0.75 },
      }),
    ],
    [
      at({
        clear: 5,
        crown: { radius: 9, height: 6.5 },
        trunkRadius: 0.55,
        forks: [7, 4, 4],
        rise: [0.25, 0.7],
        spread: 0.6,
        gnarl: 0.1,
        leaves: { count: 3300, size: 0.85 },
      }),
    ],
  ],
};

const olive = (clear: number, radius: number, height: number, count: number): Shape => ({
  clear,
  crown: { radius, height },
  trunkRadius: 0.06 + 0.04 * height,
  forks: [4, 3, 3],
  rise: [0.5, 1.1],
  spread: 0.75,
  gnarl: 0.25,
  leaves: { count, size: 0.4 },
});

const OLIVE: Species = {
  name: "olive",
  twigs: ["twig.jpg", "twig.jpg", "twig-fruit.jpg"],
  barks: ["bark.jpg", "bark.jpg", "bark.jpg"],
  variants: [
    [at({ ...olive(0.9, 0.9, 1.6, 260), lean: 0.1 })],
    [
      at({ ...olive(1.2, 2.2, 3, 800), lean: 0.35 }, [0, 0, 0], 0.4),
      at({ ...olive(1.0, 1.6, 2.4, 380), lean: 0.6 }, [0.25, 0, 0.15], 3.3),
    ],
    [
      at(
        { ...olive(1.4, 3, 3.8, 1100), trunkRadius: 0.32, lean: 0.5, gnarl: 0.35 },
        [0, 0, 0],
        1.2,
      ),
      at(
        { ...olive(1.1, 2.2, 3, 600), trunkRadius: 0.22, lean: 0.8, gnarl: 0.35 },
        [0.3, 0, -0.25],
        4.2,
      ),
    ],
  ],
};

const OAK: Species = {
  name: "oak",
  twigs: ["twig-light.jpg", "twig-acorns.jpg", "twig-light.jpg"],
  barks: ["bark.jpg", "bark.jpg", "bark.jpg"],
  variants: [
    [
      at({
        clear: 2,
        crown: { radius: 2.8, height: 5 },
        trunkRadius: 0.14,
        forks: [5, 3, 3],
        rise: [0.6, 1.25],
        spread: 0.55,
        gnarl: 0.08,
        leaves: { count: 975, size: 0.55 },
      }),
    ],
    [
      at({
        clear: 3,
        crown: { radius: 6, height: 9 },
        trunkRadius: 0.4,
        forks: [7, 4, 3],
        rise: [0.4, 1.15],
        spread: 0.65,
        gnarl: 0.12,
        leaves: { count: 2850, size: 0.65 },
      }),
    ],
    [
      at({
        clear: 3.5,
        crown: { radius: 8.5, height: 11 },
        trunkRadius: 0.7,
        forks: [8, 4, 4],
        rise: [0.3, 1.0],
        spread: 0.7,
        gnarl: 0.16,
        leaves: { count: 3900, size: 0.75 },
      }),
    ],
  ],
};

const textures = (s: Species) =>
  once(async () => ({
    atlas: packAtlas(await leafScans(s.name, [...new Set(s.twigs)]), 2048),
    barks: new Map(
      await Promise.all(
        [...new Set(s.barks)].map(async (b) => [b, await texture(s.name, b)] as const),
      ),
    ),
  }));

const speciesTrees = (s: Species): (() => Promise<PlantPart[][]>) => {
  const load = textures(s);
  return async () => {
    const tex = await load();
    const names = [...new Set(s.twigs)];
    const leaves = leafMaterial(s.name, bledAtlas(tex.atlas.pixels));
    return s.variants.map((stems, v) => {
      const parts = { bark: builder(), leaves: builder() };
      const own = [s.twigs[v] ?? names[0], ...names]
        .map((n) => tex.atlas.rects[names.indexOf(n ?? "")])
        .filter((r) => r !== undefined);
      stems.forEach((spec, i) => {
        growTree(spec, random(401 + v * 17 + i), own, parts);
      });
      const bark = tex.barks.get(s.barks[v] ?? "") ?? [...tex.barks.values()][0];
      return [
        { material: leaves, mesh: parts.leaves },
        {
          material: barkMaterial(
            `${s.name}-${s.barks[v] ?? "bark"}`.replace(/\.jpg$/, ""),
            bark ?? tex.atlas.pixels,
          ),
          mesh: parts.bark,
        },
      ];
    });
  };
};

export const TREES: Readonly<Record<string, () => Promise<PlantPart[][]>>> = {
  ficus: speciesTrees(FICUS),
  tipuana: speciesTrees(TIPUANA),
  olive: speciesTrees(OLIVE),
  oak: speciesTrees(OAK),
};
