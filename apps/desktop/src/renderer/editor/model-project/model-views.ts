/**
 * The model project's saved views (M5B.8, boards RefCorte, RefFachada and Ref3D): two sections
 * through the apartments, the front, back and side elevations, and a 3D view from the front
 * corner, and the plan placed on the first sheet (model-sheets.ts). A view looks to the left of its line a → b (core views.ts), so the front elevation
 * runs west to east below the building and looks north. Names are the project's own text, in
 * Portuguese like its rooms.
 */
import { DEFAULT_VIEW_SCALE, type ModelSnapshot } from "@grafita/core";
import { DEPTH, WIDTH } from "./model-plan.ts";

type View = ModelSnapshot["views"][number];

const OUT = 1_500;
type Pt = readonly [number, number];

const common = (id: string, level: string, name: string) => ({
  id,
  name,
  levelId: level,
  template: "general" as const,
  style: "technical" as const,
  scale: DEFAULT_VIEW_SCALE,
  hidden: [],
});

const across = (
  view: ReturnType<typeof common>,
  kind: "section" | "elevation",
  [a, b]: readonly [Pt, Pt],
  depth: number,
): View => ({
  ...view,
  kind,
  line: { a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] } },
  depth,
});

/** The 3D view from the front right corner, high enough to see into the rooms. */
const view3d = (view: ReturnType<typeof common>): View => ({
  ...view,
  kind: "3d",
  scene: {
    eye: { x: WIDTH * 1.15, y: -DEPTH * 0.95, z: 14_000 },
    target: { x: WIDTH / 2, y: DEPTH / 2, z: 1_200 },
    projection: "perspective",
    style: "porcelain",
    sun: true,
    month: 6,
    hour: 15,
  },
});

/** The views, with ids from `id(n)` and drawn on `level`. */
export const modelViews = (id: (n: number) => string, level: string): View[] => [
  across(
    common(id(1), level, "Corte A"),
    "section",
    [
      [-OUT, 5_400],
      [WIDTH + OUT, 5_400],
    ],
    DEPTH,
  ),
  across(
    common(id(2), level, "Corte B"),
    "section",
    [
      [6_000, DEPTH + OUT],
      [6_000, -OUT],
    ],
    WIDTH,
  ),
  across(
    common(id(3), level, "Fachada frontal"),
    "elevation",
    [
      [-OUT, -OUT],
      [WIDTH + OUT, -OUT],
    ],
    DEPTH + 2 * OUT,
  ),
  across(
    common(id(4), level, "Fachada posterior"),
    "elevation",
    [
      [WIDTH + OUT, DEPTH + OUT],
      [-OUT, DEPTH + OUT],
    ],
    DEPTH + 2 * OUT,
  ),
  across(
    common(id(5), level, "Fachada lateral"),
    "elevation",
    [
      [-OUT, DEPTH + OUT],
      [-OUT, -OUT],
    ],
    WIDTH + 2 * OUT,
  ),
  view3d(common(id(6), level, "Vista 3D · 01")),
  { ...common(id(7), level, "Planta baixa – tipo"), kind: "plan" },
];
