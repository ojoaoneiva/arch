/**
 * Australian fan palm (Licuala ramsayi) from the author's scans (M9): a short ringed trunk and
 * a spray of long thin petioles, each holding one round pleated leaf (a cupped fan card,
 * leaf-card.ts) tilted up and out; the youngest paler and more upright. Three sizes.
 *
 * Where the petiole meets each scanned leaf (`CENTRES`) was read off the cut-out scans. Sizes
 * from the species' typical habit (VERIFICAR before they are quoted). Metres, Y up.
 */
import type { AtlasRect } from "./frond-atlas.ts";
import { arc, fan, heading } from "./leaf-card.ts";
import { add, builder, dot, mul, norm, random, sub, tube, type V3 } from "./mesh-builder.ts";
import { barkMaterial, bledAtlas, leafMaterial, once, stripTube } from "./plant-kit.ts";
import type { PlantPart } from "./plant-document.ts";
import { lengthOf } from "./rosette.ts";
import { packAtlas } from "./scan-atlas.ts";
import { leafScans, texture } from "./scan-load.ts";

const GOLDEN = (137.5 * Math.PI) / 180;
/** Green leaf, pale leaf: where the petiole meets the fan, as a share of the cropped scan. */
const CENTRES: readonly (readonly [number, number])[] = [
  [0.5, 0.58],
  [0.5, 0.62],
];

const kit = once(async () => {
  const atlas = packAtlas(
    await leafScans("licuala", ["leaf-green.jpg", "leaf-pale.jpg", "petiole.jpg"]),
    2048,
  );
  return {
    rects: atlas.rects,
    leaves: leafMaterial("licuala", bledAtlas(atlas.pixels)),
    bark: barkMaterial("licuala", await texture("licuala", "trunk.jpg")),
  };
});

interface Form {
  readonly trunk: number;
  readonly leaves: number;
  readonly petiole: readonly [number, number];
  readonly size: number;
}

const FORMS: readonly Form[] = [
  { trunk: 0.12, leaves: 10, petiole: [0.55, 0.95], size: 0.65 },
  { trunk: 0.45, leaves: 13, petiole: [0.75, 1.25], size: 0.8 },
  { trunk: 0.95, leaves: 16, petiole: [0.9, 1.45], size: 0.95 },
];

/** The leaf faces up and out: its normal leans `tilt` from vertical towards `azimuth`. */
const frame = (
  end: V3,
  along: V3,
  azimuth: number,
  tilt: number,
): { at: V3; up: V3; normal: V3 } => {
  const normal = heading(azimuth, Math.PI / 2 - tilt);
  const flat = sub(along, mul(normal, dot(along, normal)));
  const up =
    Math.hypot(...flat) < 0.1 ? norm([Math.cos(azimuth), 0, Math.sin(azimuth)]) : norm(flat);
  return { at: end, up, normal };
};

const licualaOf = (form: Form, seed: number, tex: Awaited<ReturnType<typeof kit>>): PlantPart[] => {
  const rnd = random(seed);
  const [leaves, bark] = [builder(), builder()];
  const top: V3 = [0, form.trunk, 0];
  tube(bark, [[0, 0, 0], [0, form.trunk * 0.5, 0], top], (t) => 0.06 - 0.015 * t, {
    sides: 8,
    vRepeat: 0.5,
  });
  const [green, pale, petiole] = [0, 1, 2].map((i) => tex.rects[i] as AtlasRect) as [
    AtlasRect,
    AtlasRect,
    AtlasRect,
  ];
  for (let i = 0; i < form.leaves; i += 1) {
    const age = i / (form.leaves - 1);
    const azimuth = i * GOLDEN + 0.3 * rnd();
    const length =
      form.petiole[0] +
      (form.petiole[1] - form.petiole[0]) * Math.min(1, 0.3 + age) * (0.9 + 0.2 * rnd());
    const path = arc(top, [azimuth, 1.35 - 0.8 * age + 0.1 * rnd()], {
      length,
      sag: 0.04 + 0.1 * age,
      rows: 4,
    });
    stripTube(leaves, path, (t) => 0.012 - 0.005 * t, {
      rect: petiole,
      strip: 0.5,
      grain: { sides: 4, vRepeat: lengthOf(path) },
    });
    const end = path[path.length - 1] as V3;
    const along = norm(sub(end, path[path.length - 2] as V3));
    const young = age < 0.25 && rnd() < 0.7;
    fan(leaves, frame(add(end, mul(along, 0.01)), along, azimuth, 0.35 + 0.6 * age), {
      rect: young ? pale : green,
      centre: CENTRES[young ? 1 : 0] ?? [0.5, 0.6],
      size: form.size * (young ? 0.8 : 1) * (0.9 + 0.2 * rnd()),
      cup: 0.25,
    });
  }
  return [
    { material: tex.leaves, mesh: leaves },
    { material: tex.bark, mesh: bark },
  ];
};

export const licuala = async (): Promise<PlantPart[][]> => {
  const tex = await kit();
  return FORMS.map((form, v) => licualaOf(form, 951 + v, tex));
};
