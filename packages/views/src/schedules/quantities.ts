/**
 * Quantitativos and the lot sheet (ficha do terreno), M5.3. Quantities are the plain sums an
 * estimate starts from: wall length, face area (length × height, openings not deducted, as
 * stated in the row) and volume by the wall type's thickness; slab, floor and ceiling areas;
 * concrete of columns and footings; counts of everything placed. The lot sheet reads the
 * terrain: lot area, the area inside the setback, what the ground-level slabs occupy and the
 * height range of the survey.
 */
import {
  POOL,
  TERRAIN,
  wallLayers,
  type ColumnProps,
  type Element,
  type FoundationProps,
  type Model,
  type SurfaceProps,
  type TerrainProps,
  type WallProps,
  type WallTypeProps,
} from "@grafita/core";
import { area } from "@grafita/geometry";
import { setbackRing } from "../terrain/setback.ts";
import { poolRows } from "../pool/pool-quantities.ts";
import {
  column,
  label,
  perimeter,
  round2,
  type Row,
  type Schedule,
  type ScheduleCell,
} from "./schedule-types.ts";

const sum = (elements: readonly Element[], f: (e: Element) => number): number =>
  elements.reduce((total, e) => total + f(e), 0);

const length = (p: WallProps): number => Math.hypot(p.end.x - p.start.x, p.end.y - p.start.y);

const thicknessOf = (model: Model, p: WallProps): number => {
  const type = model.types.get(p.typeId)?.props as unknown as WallTypeProps | undefined;
  return wallLayers(p, type)?.reduce((total, layer) => total + layer.thickness, 0) ?? 0;
};

const columnVolume = (p: ColumnProps): number =>
  (p.shape === "circle" ? Math.PI * (p.width / 2) ** 2 : p.width * p.depth) * p.height;

const surfaceArea = (e: Element): number => area((e.props as unknown as SurfaceProps).boundary);

const wallRows = (model: Model, walls: readonly Element[]): Row[] => {
  const p = (e: Element): WallProps => e.props as unknown as WallProps;
  return [
    ["schedule.item.wallLength", sum(walls, (e) => length(p(e))) / 1000, "m"],
    ["schedule.item.wallArea", sum(walls, (e) => length(p(e)) * p(e).height) / 1e6, "m²"],
    [
      "schedule.item.wallVolume",
      sum(walls, (e) => length(p(e)) * p(e).height * thicknessOf(model, p(e))) / 1e9,
      "m³",
    ],
  ];
};

/** Volume of each layer material over every wall (board rule 6: sums by layer material). */
const layerRows = (model: Model, walls: readonly Element[]): Row[] => {
  const volumes = new Map<string, number>();
  for (const e of walls) {
    const p = e.props as unknown as WallProps;
    const type = model.types.get(p.typeId)?.props as unknown as WallTypeProps | undefined;
    for (const layer of wallLayers(p, type) ?? []) {
      const volume = length(p) * p.height * layer.thickness;
      volumes.set(layer.material, (volumes.get(layer.material) ?? 0) + volume);
    }
  }
  return [...volumes].map(([material, volume]): Row => [
    `schedule.item.layer.${material}`,
    volume / 1e9,
    "m³",
  ]);
};

const COUNTED = [
  "door",
  "window",
  "opening",
  "stair",
  "ramp",
  "pool",
  "furniture",
  "device",
  "joinery",
];
/** The label of a count: the toolbar name of what is placed. */
const COUNT_LABEL: Readonly<Record<string, string>> = {
  device: "schedule.item.devices",
  joinery: "toolbar.cabinet",
};

export const quantities = (model: Model): Schedule => {
  const all = [...model.elements.values()];
  const of = (kind: string): Element[] => all.filter((e) => e.kind === kind);
  const walls = of("wall");
  const columns = of("column");
  const footings = of("foundation");
  const rows: Row[] = [
    ...(walls.length > 0 ? wallRows(model, walls) : []),
    ...layerRows(model, walls),
    ...(["slab", "floor", "ceiling"] as const).map((kind): Row => [
      `schedule.item.${kind}Area`,
      sum(of(kind), surfaceArea) / 1e6,
      "m²",
    ]),
    [
      "schedule.item.columnVolume",
      sum(columns, (e) => columnVolume(e.props as unknown as ColumnProps)) / 1e9,
      "m³",
    ],
    [
      "schedule.item.foundationVolume",
      sum(footings, (e) => {
        const f = e.props as unknown as FoundationProps;
        return f.width * f.depth * f.thickness;
      }) / 1e9,
      "m³",
    ],
    ...poolRows(of(POOL)),
    ...["column", "foundation", ...COUNTED].map((kind): Row => [
      COUNT_LABEL[kind] ?? `toolbar.${kind}`,
      of(kind).length,
      "un",
    ]),
  ];
  return {
    id: "quantities",
    columns: ["item", "quantity", "unit"].map(column),
    rows: rows
      .filter(([, value]) => value > 0)
      .map(([key, value, unit]): ScheduleCell[] => [label(key), round2(value), unit]),
  };
};

const lotRows = (model: Model, terrain: Element): Row[] => {
  const p = terrain.props as unknown as TerrainProps;
  const lot = area(p.boundary) / 1e6;
  const built =
    sum(
      [...model.elements.values()].filter(
        (e) => e.kind === "slab" && e.levelId === terrain.levelId,
      ),
      surfaceArea,
    ) / 1e6;
  const zs = p.points.map((s) => s.z);
  const low = zs.length === 0 ? 0 : Math.min(...zs);
  const high = zs.length === 0 ? 0 : Math.max(...zs);
  return [
    ["schedule.item.lotArea", lot, "m²"],
    ["schedule.item.lotPerimeter", perimeter(p.boundary) / 1000, "m"],
    ...(p.setback > 0
      ? ([
          ["schedule.item.buildableArea", area(setbackRing(p.boundary, p.setback)) / 1e6, "m²"],
        ] as Row[])
      : []),
    ["schedule.item.builtArea", built, "m²"],
    ["schedule.item.occupation", lot === 0 ? 0 : (built / lot) * 100, "%"],
    ["schedule.item.lowest", low / 1000, "m"],
    ["schedule.item.highest", high / 1000, "m"],
    ["schedule.item.heightDifference", (high - low) / 1000, "m"],
  ];
};

export const lotSheet = (model: Model): Schedule => {
  const terrain = [...model.elements.values()].find((e) => e.kind === TERRAIN);
  return {
    id: "lotSheet",
    columns: ["item", "quantity", "unit"].map(column),
    rows: (terrain === undefined ? [] : lotRows(model, terrain)).map(
      ([key, value, unit]): ScheduleCell[] => [label(key), round2(value), unit],
    ),
  };
};
