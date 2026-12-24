/**
 * The model project's saved views (M5B.8, boards RefCorte, RefFachada and Ref3D): two sections
 * through the apartments, the front, back and side elevations, and a 3D view from the front
 * corner, and the plan placed on the first sheet (model-sheets.ts). A view looks to the left of its line a → b (core views.ts), so the front elevation
 * runs west to east below the building and looks north. Names are the project's own text, in
 * Portuguese like its rooms.
 */
import { DEFAULT_VIEW_SCALE, type ModelSnapshot, type Scene3d } from "@grafita/core";
import { FLOOR_HEIGHT, TYPICAL_FLOORS } from "./model-building.ts";
import { DEPTH, WIDTH } from "./model-plan.ts";

type View = ModelSnapshot["views"][number];

const OUT = 1_500;
/** Corte A crosses the building through both flights of the stair (board "Corte · referência
 * principal"), looking north at the lift and the core beyond. */
const CUT_Y = 1_800;
/** Corte B runs along the stair's first flight, so its cut flight shows its slope. */
const FLIGHT_X = 8_971;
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

/** The pavimento tipo's floor (model-building.ts: 50 cm site step plus the ground floor). */
const TIPO = 500 + FLOOR_HEIGHT;
const TOP = TIPO + TYPICAL_FLOORS * FLOOR_HEIGHT;
type Scene = Scene3d;
const SUN = { sun: true, month: 6, hour: 15 } as const;

const view3d = (view: ReturnType<typeof common>, scene: Scene): View => ({
  ...view,
  kind: "3d",
  scene,
});

/** Into the apartments from the front right corner, the floors above cut away at 1.50 m. */
const intoTipo: Scene = {
  eye: { x: WIDTH * 1.15, y: -DEPTH * 0.95, z: TIPO + 14_000 },
  target: { x: WIDTH / 2, y: DEPTH / 2, z: TIPO + 1_200 },
  projection: "perspective",
  style: "grey",
  ...SUN,
  cut: { direction: "horizontal", position: TIPO + 1_500 },
};

/** Visão geral do edifício: the whole building on its site, from the street corner. */
const overview: Scene = {
  eye: { x: WIDTH * 2.1, y: -DEPTH * 2.6, z: TOP * 0.9 },
  target: { x: WIDTH / 2, y: DEPTH / 2 + 2_500, z: TOP * 0.4 },
  projection: "perspective",
  style: "grey",
  ...SUN,
};

/** Pavimentos explodidos: an axonometric with every level lifted 4 m apart. */
const exploded: Scene = {
  eye: { x: WIDTH * 3, y: -DEPTH * 3.5, z: TOP * 3 },
  target: { x: WIDTH / 2, y: DEPTH / 2 + 2_500, z: TOP },
  projection: "orthographic",
  style: "grey",
  ...SUN,
  explode: 4_000,
};

/** The two sections and three elevations. */
const drawings = (id: (n: number) => string, level: string): View[] => [
  across(
    common(id(1), level, "Corte A"),
    "section",
    [
      [-OUT, CUT_Y],
      [WIDTH + OUT, CUT_Y],
    ],
    DEPTH - CUT_Y,
  ),
  across(
    common(id(2), level, "Corte B"),
    "section",
    [
      [FLIGHT_X, DEPTH + OUT],
      [FLIGHT_X, -OUT],
    ],
    WIDTH - FLIGHT_X,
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
];

/** The views, with ids from `id(n)` and drawn on `level`. */
export const modelViews = (id: (n: number) => string, level: string): View[] => [
  ...drawings(id, level),
  view3d(common(id(6), level, "Vista 3D · 01"), intoTipo),
  { ...common(id(7), level, "Planta baixa – tipo"), kind: "plan" },
  view3d(common(id(8), level, "Visão geral do edifício"), overview),
  view3d(common(id(9), level, "Pavimentos explodidos"), exploded),
];
