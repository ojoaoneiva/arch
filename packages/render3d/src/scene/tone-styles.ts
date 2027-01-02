/**
 * The styles drawn in flat tones (M10 block 2, docs/14 sections 14, 17, 18 and 19): Branco,
 * Brutalista, Jardim and Monocromático. Every colour was measured on the author's references
 * or mixed from the project's ink. Finishes never show: the style is the drawing.
 */
import { DEFAULT_INK, type MonochromeInk } from "@grafita/core";
import { mix, monochromeTones, toHex, type Rgb, type SolidMaterial } from "@grafita/views";
import type { FaceTones, FigureLook, LightLook, StyleLook, ToneLook } from "./style-look.ts";
import type { MaterialLook, Palette } from "./style-palettes.ts";

/** Only the direction and the shadow of these lights count. */
const LIGHT: LightLook = {
  ambient: 1,
  sky: 0xffffff,
  ground: 0xffffff,
  hemisphere: 0,
  key: 0,
  sun: 1,
  sunColor: 0xffffff,
  softness: 1,
};

const faces = (
  top: number,
  lit: number,
  shade: number,
  rest: Pick<FaceTones, "under" | "shadow">,
): FaceTones => ({ top, lit, shade, ...rest });

/** The palette is read for what is seen through and what is left out. */
const paletteOf = (tones: ToneLook["faces"], glass: number): Palette =>
  Object.fromEntries(
    Object.entries(tones).map(([material, { lit }]): [string, MaterialLook] => [
      material,
      { color: lit, opacity: material === "glass" ? glass : 1 },
    ]),
  ) as unknown as Palette;

interface Drawn {
  readonly tones: ToneLook;
  readonly glass: number;
  readonly paper: number;
  readonly cap: number;
  readonly edges: StyleLook["edges"];
}

const drawn = ({ tones, glass, paper, cap, edges }: Drawn): StyleLook => ({
  palette: paletteOf(tones.faces, glass),
  finishes: false,
  surface: "lambert",
  tones,
  background: [paper, paper],
  edges,
  cap,
  light: LIGHT,
});

/** The same tones for what is built, and each material that differs. */
const allFaces = (
  built: FaceTones,
  others: Partial<Record<SolidMaterial, FaceTones>>,
): ToneLook["faces"] => ({
  wall: built,
  slab: built,
  floor: built,
  ceiling: built,
  glass: built,
  frame: built,
  furniture: built,
  structure: built,
  terrain: built,
  vegetation: built,
  water: built,
  ...others,
});

const WHITE_SHADOW = { under: 0xd6d7d1, shadow: 0xc6c7c0 };
type Four = readonly [number, number, number, number];
/** Every family in the same four tones. */
const oneFamily = (tones: Four): FigureLook["plants"] => ({
  cool: tones,
  olive: tones,
  bark: tones,
  flower: tones,
});

const OLIVE = faces(0xb9b9a8, 0xa9a997, 0x8f8f7c, { under: 0x8f8f7c, shadow: 0x9a9a88 });

const WHITE = drawn({
  tones: {
    faces: allFaces(faces(0xfcfcfa, 0xf2f3ed, 0xc6c7c2, WHITE_SHADOW), {
      floor: faces(0xeceee6, 0xeceee6, 0xc6c7c2, WHITE_SHADOW),
      glass: faces(0xe3e9e6, 0xe3e9e6, 0xccd3d0, WHITE_SHADOW),
      frame: faces(0xd2d3cd, 0xc9cac4, 0xadaea8, { under: 0xadaea8, shadow: 0xadaea8 }),
      furniture: faces(0xfafaf7, 0xf0f1eb, 0xcfd0ca, WHITE_SHADOW),
      terrain: faces(0xeeefe4, 0xe6e7d9, 0xb9b9b1, { under: 0xb9b9b1, shadow: 0xc9cabf }),
      vegetation: OLIVE,
      water: faces(0xdfe6e4, 0xdfe6e4, 0xccd3d0, WHITE_SHADOW),
    }),
    joints: { color: 0xdfe0d8, size: 600 },
    base: { color: 0x59654d, height: 120 },
    figures: { plants: oneFamily([0x8f8f7c, 0xa9a997, 0xb9b9a8, 0xcfcfc2]), person: 0xffffff },
  },
  glass: 0.4,
  paper: 0xfefefe,
  cap: 0xb4b5af,
  edges: {
    contour: { color: 0x8f908a, strength: 0.9 },
    jump: { color: 0xa9aaa4, strength: 0.9, fade: 0.5 },
    crease: { color: 0xb9bab4, strength: 0.8, fade: 0.7 },
  },
});

/** Paper and ink of the engraving; the hatches make the tones in between (17.1). */
export const BRUTALIST_PAPER = 0xf0ece0;
export const BRUTALIST_INK = 0x141312;
const ENGRAVED = { under: BRUTALIST_PAPER, shadow: 0x4a4945 };
const PAPER = faces(BRUTALIST_PAPER, BRUTALIST_PAPER, BRUTALIST_PAPER, ENGRAVED);

const BRUTALIST = drawn({
  tones: {
    faces: allFaces(PAPER, {
      glass: faces(0x24231f, 0x24231f, 0x191816, { under: 0x191816, shadow: 0x191816 }),
      vegetation: faces(0xe2ded2, 0xd4d0c5, 0xc0bdb4, { under: 0xc0bdb4, shadow: 0xc0bdb4 }),
    }),
    joints: { color: 0xb1aea5, size: 1000 },
    hatch: { ink: BRUTALIST_INK },
    figures: {
      plants: oneFamily([0xc0bdb4, 0xd4d0c5, 0xe2ded2, 0xece8dc]),
      person: BRUTALIST_PAPER,
    },
  },
  glass: 1,
  paper: BRUTALIST_PAPER,
  cap: BRUTALIST_INK,
  edges: {
    contour: { color: BRUTALIST_INK, strength: 1 },
    jump: { color: BRUTALIST_INK, strength: 1, fade: 0.3 },
    crease: { color: BRUTALIST_INK, strength: 0.95, fade: 0.5 },
    figures: true,
    grain: 0.02,
  },
});

/**
 * The same engraving under the lines of a section or elevation (17.3): drawn from the front, the
 * ground's shadow is a flat light grey, without strokes.
 */
export const BRUTALIST_DRAWING: StyleLook = {
  ...BRUTALIST,
  ...(BRUTALIST.tones === undefined
    ? {}
    : {
        tones: {
          ...BRUTALIST.tones,
          faces: { ...BRUTALIST.tones.faces, terrain: { ...PAPER, shadow: 0xd4d0c5 } },
        },
      }),
};

const PALE = { under: 0xf2f2f2, shadow: 0xe4e6e1 };

const GARDEN = drawn({
  tones: {
    faces: allFaces(faces(0xffffff, 0xfafafa, 0xeeeeee, PALE), {
      floor: faces(0xf6f6f5, 0xf6f6f5, 0xeeeeee, PALE),
      terrain: faces(0xe4ebd3, 0xdbe4c6, 0xcfd6bd, { under: 0xcfd6bd, shadow: 0xc9d3b4 }),
      water: faces(0xe3ecee, 0xe3ecee, 0xd3dcde, PALE),
      vegetation: faces(0xbac9a5, 0xa8b69a, 0x97a48a, { under: 0x97a48a, shadow: 0x97a48a }),
    }),
    patches: [0xdde6ca, 0xd3dfba],
    figures: {
      plants: {
        cool: [0x97a48a, 0xa8b69a, 0xbac9a5, 0xcfd6bd],
        olive: [0x5a6a48, 0x6e7f55, 0x93a76e, 0xc3cc94],
        bark: [0x8c8a80, 0xa5a399, 0xbdbbb2, 0xd4d2ca],
        flower: [0xb8483c, 0xcf6350, 0xe0a63f, 0xf0c765],
      },
      person: 0xb5b5b5,
    },
  },
  glass: 0.45,
  paper: 0xffffff,
  cap: 0xd2d3d1,
  edges: {
    contour: { color: 0x3b3e3b, strength: 0.95 },
    jump: { color: 0x5d605d, strength: 0.8, fade: 0.5 },
    crease: { color: 0x7d807d, strength: 0.65, fade: 0.7 },
  },
});

const monochrome = (ink: MonochromeInk): StyleLook => {
  const { line, floor, lit, shade } = monochromeTones(ink);
  const white: Rgb = [1, 1, 1];
  const hex = (color: Rgb): number => toHex(color);
  const under = hex(mix(lit, shade, 0.6));
  const built = faces(hex(floor), hex(lit), hex(shade), {
    under,
    shadow: hex(mix(lit, shade, 0.25)),
  });
  const light = faces(hex(mix(white, floor, 0.4)), hex(floor), hex(lit), {
    under: hex(lit),
    shadow: hex(lit),
  });
  return drawn({
    tones: {
      faces: allFaces(built, {
        furniture: light,
        frame: faces(0xffffff, 0xffffff, hex(floor), { under: hex(floor), shadow: hex(floor) }),
        terrain: faces(hex(mix(white, floor, 0.5)), hex(floor), hex(lit), {
          under: hex(lit),
          shadow: hex(mix(floor, lit, 0.7)),
        }),
        vegetation: light,
        water: light,
      }),
      figures: {
        plants: oneFamily([hex(shade), hex(lit), hex(floor), hex(mix(white, floor, 0.5))]),
        person: 0xffffff,
      },
    },
    glass: 0.55,
    paper: 0xffffff,
    cap: hex(line),
    edges: {
      contour: { color: hex(line), strength: 1 },
      jump: { color: hex(line), strength: 0.9, fade: 0.4 },
      crease: { color: hex(line), strength: 0.75, fade: 0.6 },
      figures: true,
      occlusion: 0.1,
    },
  });
};

const inks = new Map<string, StyleLook>();

/** The Monocromático look of an ink; the same object for the same ink. */
export const monochromeLook = (ink: MonochromeInk = DEFAULT_INK): StyleLook => {
  const key = `${ink.color}:${String(ink.fill)}`;
  const known = inks.get(key) ?? monochrome(ink);
  // The picker can pass through many colours; only the last few are worth keeping.
  if (inks.size > 16) inks.clear();
  inks.set(key, known);
  return known;
};

export const TONE_LOOKS = { white: WHITE, brutalist: BRUTALIST, garden: GARDEN } as const;
