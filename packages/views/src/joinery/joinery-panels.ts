/**
 * The boards of a cabinet run (M4.1, M4.2): every side, top, bottom, divider, shelf, back,
 * plinth, door and drawer front as an axis-aligned box in the run's local frame (x along the
 * width, y from the back (0) to the front (depth), z up from the base). Plan, 3D, elevations
 * and the cut list are all derived from this one list.
 *
 * Construction (simple Brazilian MDF cabinet): the carcass sits on a recessed plinth and is
 * `depth − thickness` deep; doors and drawer fronts take the front `thickness`. Dividers sit on
 * the module joints; shelves are spread evenly above the drawers.
 */
import type { JoineryModule, JoineryProps } from "@grafita/core";

export const PANEL_ROLES = [
  "side",
  "top",
  "bottom",
  "divider",
  "shelf",
  "back",
  "plinth",
  "door",
  "drawer",
] as const;
export type PanelRole = (typeof PANEL_ROLES)[number];

export interface Panel {
  readonly role: PanelRole;
  /** Index of the module it belongs to; undefined for carcass boards. */
  readonly module?: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}

/** Gap between fronts (doors, drawers), in millimetres. */
export const FRONT_GAP = 3;
/** How far the plinth board is set back from the carcass front. */
export const PLINTH_SETBACK = 50;
/** Shelves stop short of the doors. */
const SHELF_SETBACK = 20;

type Shape = Pick<
  JoineryProps,
  "height" | "depth" | "thickness" | "back" | "plinth" | "drawerHeight" | "modules"
>;

const panel = (role: PanelRole, at: Omit<Panel, "role">): Panel => ({ role, ...at });

/** Left edges of each module and the run's total width. */
export const moduleEdges = (modules: readonly JoineryModule[]): readonly number[] => {
  const edges = [0];
  for (const m of modules) edges.push((edges.at(-1) ?? 0) + m.width);
  return edges;
};

const carcass = (s: Shape, width: number): Panel[] => {
  const t = s.thickness;
  const deep = s.depth - t;
  const inner = { x: t, w: width - 2 * t };
  const out: Panel[] = [
    panel("side", { x: 0, y: 0, z: s.plinth, w: t, d: deep, h: s.height - s.plinth }),
    panel("side", { x: width - t, y: 0, z: s.plinth, w: t, d: deep, h: s.height - s.plinth }),
    panel("bottom", { ...inner, y: 0, z: s.plinth, d: deep, h: t }),
    panel("top", { ...inner, y: 0, z: s.height - t, d: deep, h: t }),
  ];
  if (s.back > 0) {
    const z = s.plinth + t;
    out.push(panel("back", { ...inner, y: 0, z, d: s.back, h: s.height - t - z }));
  }
  if (s.plinth > 0) {
    const y = deep - PLINTH_SETBACK - t;
    out.push(panel("plinth", { x: 0, y, z: 0, w: width, d: t, h: s.plinth }));
  }
  return out;
};

const dividers = (s: Shape, edges: readonly number[]): Panel[] => {
  const t = s.thickness;
  const z = s.plinth + t;
  return edges.slice(1, -1).map((x) =>
    panel("divider", {
      x: x - t / 2,
      y: s.back,
      z,
      w: t,
      d: s.depth - t - s.back,
      h: s.height - t - z,
    }),
  );
};

interface Bay {
  readonly index: number;
  readonly module: JoineryModule;
  /** Outer span of the module (fronts cover it). */
  readonly x0: number;
  readonly x1: number;
  /** Inner span between sides or dividers. */
  readonly in0: number;
  readonly in1: number;
}

const bays = (s: Shape, edges: readonly number[]): Bay[] =>
  s.modules.map((module, index) => {
    const x0 = edges[index] ?? 0;
    const x1 = edges[index + 1] ?? x0;
    const first = index === 0;
    const last = index === s.modules.length - 1;
    const t = s.thickness;
    return { index, module, x0, x1, in0: x0 + (first ? t : t / 2), in1: x1 - (last ? t : t / 2) };
  });

const drawerFronts = (s: Shape, bay: Bay): Panel[] =>
  Array.from({ length: bay.module.drawers }, (_, k) =>
    panel("drawer", {
      module: bay.index,
      x: bay.x0 + FRONT_GAP / 2,
      y: s.depth - s.thickness,
      z: s.plinth + k * s.drawerHeight + FRONT_GAP / 2,
      w: bay.x1 - bay.x0 - FRONT_GAP,
      d: s.thickness,
      h: s.drawerHeight - FRONT_GAP,
    }),
  );

/** Where the open part of a bay starts: above its drawers. */
export const bayFloor = (s: Shape, module: JoineryModule): number =>
  module.drawers === 0 ? s.plinth + s.thickness : s.plinth + module.drawers * s.drawerHeight;

const shelves = (s: Shape, bay: Bay): Panel[] => {
  const floor = bayFloor(s, bay.module);
  const ceiling = s.height - s.thickness;
  const step = (ceiling - floor) / (bay.module.shelves + 1);
  return Array.from({ length: bay.module.shelves }, (_, k) =>
    panel("shelf", {
      module: bay.index,
      x: bay.in0,
      y: s.back,
      z: floor + step * (k + 1) - s.thickness / 2,
      w: bay.in1 - bay.in0,
      d: s.depth - s.thickness - s.back - SHELF_SETBACK,
      h: s.thickness,
    }),
  );
};

const doors = (s: Shape, bay: Bay): Panel[] => {
  const { doors: kind, leaves, drawers } = bay.module;
  if (kind === "none") return [];
  const z0 = drawers === 0 ? s.plinth : s.plinth + drawers * s.drawerHeight;
  const height = s.height - z0 - FRONT_GAP;
  if (height <= 0) return [];
  const width = (bay.x1 - bay.x0) / leaves;
  const sliding = kind === "sliding" && leaves === 2;
  return Array.from({ length: leaves }, (_, k) => {
    // Sliding leaves run on two rails and overlap 15 mm in the middle.
    const x = bay.x0 + k * width + FRONT_GAP / 2 - (sliding && k === 1 ? 15 : 0);
    const back = sliding && k === 1 ? s.thickness : 0;
    return panel("door", {
      module: bay.index,
      x,
      y: s.depth - s.thickness - back,
      z: z0 + FRONT_GAP / 2,
      w: width - FRONT_GAP + (sliding ? 15 : 0),
      d: s.thickness,
      h: height,
    });
  });
};

export const joineryPanels = (s: Shape): readonly Panel[] => {
  const edges = moduleEdges(s.modules);
  const width = edges.at(-1) ?? 0;
  const parts = bays(s, edges).flatMap((bay) => [
    ...drawerFronts(s, bay),
    ...shelves(s, bay),
    ...doors(s, bay),
  ]);
  return [...carcass(s, width), ...dividers(s, edges), ...parts];
};
