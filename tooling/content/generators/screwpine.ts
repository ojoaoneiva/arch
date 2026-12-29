/**
 * Screwpine (Pandanus) from the author's scans (M9): a short trunk on splayed prop roots, forking
 * two by two into branches, each tip a spiral rosette of long strap leaves (rosette.ts), the
 * older yellowing, the dead hanging. Three sizes.
 *
 * Sizes from the species' typical habit (VERIFICAR before they are quoted). Metres, Y up.
 */
import type { AtlasRect } from "./frond-atlas.ts";
import {
  add,
  builder,
  cross,
  mul,
  norm,
  perpendicular,
  random,
  tube,
  type Builder,
  type V3,
} from "./mesh-builder.ts";
import { barkMaterial, bledAtlas, leafMaterial, once, stripTube } from "./plant-kit.ts";
import type { PlantPart } from "./plant-document.ts";
import { rosette } from "./rosette.ts";
import { packAtlas } from "./scan-atlas.ts";
import { leafScans, texture } from "./scan-load.ts";

const kit = once(async () => {
  const atlas = packAtlas(
    await leafScans("pandanus", [
      "leaf-green.jpg",
      "leaf-yellow.jpg",
      "leaf-dry.jpg",
      "prop-root.jpg",
    ]),
    2048,
  );
  return {
    rects: atlas.rects,
    leaves: leafMaterial("pandanus", bledAtlas(atlas.pixels)),
    bark: barkMaterial("pandanus", await texture("pandanus", "trunk.jpg")),
  };
});

interface Form {
  readonly clear: number;
  readonly radius: number;
  /** Forks at each level below the trunk. */
  readonly forks: readonly number[];
  readonly branch: number;
  readonly roots: number;
}

const FORMS: readonly Form[] = [
  { clear: 0.8, radius: 0.08, forks: [2, 2], branch: 0.7, roots: 4 },
  { clear: 1.2, radius: 0.12, forks: [3, 2], branch: 0.95, roots: 6 },
  { clear: 1.7, radius: 0.16, forks: [3, 2, 2], branch: 1.05, roots: 8 },
];

interface Ctx {
  readonly rects: readonly AtlasRect[];
  readonly rnd: () => number;
  readonly bark: Builder;
  readonly leaves: Builder;
}

const rect = (ctx: Ctx, i: number): AtlasRect => ctx.rects[i] ?? (ctx.rects[0] as AtlasRect);

const crown = (ctx: Ctx, at: V3, scale: number): void => {
  rosette(
    ctx.leaves,
    {
      at,
      leaves: 22,
      length: [0.5 * scale, 1.25 * scale],
      rise: [1.35, -0.5],
      sag: [0.05, 0.6],
      fold: 0.35,
      width: 1,
      scan: (age, x) => (age > 0.7 && x < 0.35 ? rect(ctx, 1) : rect(ctx, 0)),
      rows: 8,
      dry: { count: 3, scan: rect(ctx, 2), length: 0.8 * scale },
      turn: ctx.rnd() * 6,
    },
    ctx.rnd,
  );
};

/** A branch from `start` along `dir`; forks by `forks`, a rosette at each end. */
const branch = (
  ctx: Ctx,
  start: V3,
  dir: V3,
  s: { length: number; radius: number; forks: readonly number[] },
): void => {
  const end = add(start, mul(dir, s.length));
  const mid = add(add(start, mul(dir, s.length * 0.5)), [0, s.length * 0.08, 0]);
  tube(ctx.bark, [start, mid, end], (t) => s.radius * (1 - 0.3 * t), { sides: 6, vRepeat: 0.6 });
  const [n, ...rest] = s.forks;
  if (n === undefined) {
    crown(ctx, end, 0.85 + 0.3 * ctx.rnd());
    return;
  }
  const side = perpendicular(dir);
  for (let i = 0; i < n; i += 1) {
    const a = (2 * Math.PI * (i + ctx.rnd() * 0.4)) / n;
    const out = add(mul(side, Math.cos(a)), mul(cross(dir, side), Math.sin(a)));
    const d = norm(add(add(dir, mul(out, 0.75)), [0, 0.35, 0]));
    branch(ctx, end, d, {
      length: s.length * (0.7 + 0.2 * ctx.rnd()),
      radius: s.radius * 0.72,
      forks: rest,
    });
  }
};

/** Prop roots from the lower trunk down to the ground, splayed around it. */
const propRoots = (ctx: Ctx, form: Form): void => {
  for (let i = 0; i < form.roots; i += 1) {
    const a = (2 * Math.PI * (i + 0.5 * ctx.rnd())) / form.roots;
    const [h, reach] = [
      form.clear * (0.25 + 0.35 * ctx.rnd()),
      form.clear * (0.35 + 0.3 * ctx.rnd()),
    ];
    const out: V3 = [Math.cos(a), 0, Math.sin(a)];
    const path = Array.from({ length: 6 }, (_, k): V3 => {
      const t = k / 5;
      return add(mul(out, form.radius * 0.6 + reach * t ** 1.4), [
        0,
        h * (1 - t) + 0.1 * h * Math.sin(Math.PI * t),
        0,
      ]);
    });
    stripTube(ctx.bark, path, () => form.radius * 0.28, {
      rect: rect(ctx, 3),
      strip: 0.35,
      grain: { sides: 5, vRepeat: 0.5 },
    });
  }
};

const screwpineOf = (
  form: Form,
  seed: number,
  tex: Awaited<ReturnType<typeof kit>>,
): PlantPart[] => {
  const ctx: Ctx = { rects: tex.rects, rnd: random(seed), bark: builder(), leaves: builder() };
  const top: V3 = [0.1 * ctx.rnd(), form.clear, 0.1 * ctx.rnd()];
  tube(ctx.bark, [[0, 0, 0], [0, form.clear * 0.5, 0], top], (t) => form.radius * (1 - 0.25 * t), {
    sides: 9,
    vRepeat: 0.7,
  });
  // The prop roots carry the leaf atlas's root scan: they go into the leaves' mesh.
  propRoots({ ...ctx, bark: ctx.leaves }, form);
  branch(ctx, top, [0, 1, 0], {
    length: form.branch * 0.6,
    radius: form.radius * 0.85,
    forks: form.forks,
  });
  return [
    { material: tex.leaves, mesh: ctx.leaves },
    { material: tex.bark, mesh: ctx.bark },
  ];
};

export const screwpine = async (): Promise<PlantPart[][]> => {
  const tex = await kit();
  return FORMS.map((form, v) => screwpineOf(form, 901 + v, tex));
};
