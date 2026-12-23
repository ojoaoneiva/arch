/**
 * Toolbar of the approved layout (A6 · F2; icons from the library board): clay 3D icons up to
 * Marcenaria, coloured 2D icons for drawing, annotation and views. Behaviour arrives with each
 * tool; until then a tool shows the "not available yet" hint.
 */
import type { IconRef } from "../icons/icon-library.ts";
import {
  withSequences,
  type AppCommand,
  type BarLayout,
  type CommandMenu,
} from "./command-registry.ts";

/** The third item lists the key sequences, space-separated: the first is shown in tooltips. */
type Entry = readonly [id: string, icon: IconRef, sequences?: string];

const command = ([id, icon, sequences]: Entry): AppCommand =>
  withSequences({ id, labelKey: `toolbar.${id}`, icon }, sequences);

const menu = (id: string, icon: IconRef, commands: readonly string[]): CommandMenu => ({
  id,
  labelKey: `toolbar.menu.${id}`,
  icon,
  commands,
});

const ENTRIES: readonly Entry[] = [
  ["wall", "building/wall", "WA"],
  ["slab", "building/floor"],
  ["floor", "building/floor", "SB"],
  ["ceiling", "building/ceiling"],
  ["roof", "building/roof"],
  ["stair", "building/stair"],
  ["ramp", "building/ramp"],
  ["railing", "building/railing"],
  ["pillar", "building/structure"],
  ["beam", "building/beam"],
  ["foundation", "building/foundation"],
  ["column", "building/column"],
  ["truss", "building/truss"],
  ["bracing", "building/bracing"],
  ["door", "building/door", "DR"],
  ["window", "building/window", "WN"],
  ["opening", "building/opening"],
  ["room", "building/room", "RM"],
  ["level", "building/level"],
  ["terrain", "building/terrain"],
  ["materials", "building/materials"],
  ["import", "building/import"],
  ["furniture", "building/furniture"],
  ["outlet", "draw/outlet", "TM"],
  ["luminaire", "draw/luminaire", "LU"],
  ["cabinet", "building/joinery"],
  ["countertop", "building/countertop"],
  ["panel", "building/panel"],
  ["module", "building/module"],
  ["line", "draw/line", "LI L"],
  ["polyline", "draw/polyline", "PL"],
  ["arc", "draw/arc", "A"],
  ["spline", "draw/spline"],
  ["freehand", "draw/freehand"],
  ["detailLine", "draw/detail-line"],
  ["gridAxis", "draw/grid-axis"],
  ["rectangle", "draw/rectangle", "REC"],
  ["circle", "draw/circle", "C"],
  ["polygon", "draw/polygon"],
  ["ellipse", "draw/ellipse"],
  ["hatch", "draw/hatch", "H"],
  ["region", "draw/region"],
  ["dimensionLinear", "draw/dimension-linear", "DI DLI"],
  ["dimensionAligned", "draw/dimension-aligned"],
  ["dimensionChain", "draw/dimension-chain"],
  ["dimensionTotal", "draw/dimension-total"],
  ["dimensionAuto", "draw/dimension-auto"],
  ["dimensionAngular", "draw/dimension-angular"],
  ["dimensionRadius", "draw/dimension-radius"],
  ["levelPlan", "draw/level-plan"],
  ["levelSection", "draw/level-section"],
  ["text", "draw/text", "TX T"],
  ["leader", "draw/leader"],
  ["roomTag", "draw/room-tag"],
  ["elementTag", "draw/element-tag", "TG"],
  ["north", "draw/north"],
  ["scaleBar", "draw/scale-bar"],
  ["legend", "draw/legend"],
  ["figures", "draw/figures"],
  ["section", "draw/section"],
  ["elevation", "draw/elevation"],
  ["sheet", "draw/sheet"],
  ["viewPlan", "draw/view-plan"],
  ["viewSection", "draw/section"],
  ["viewElevation", "draw/view-elevation"],
  ["view3d", "draw/view-3d"],
  ["viewDetail", "draw/view-detail"],
  ["insertView", "draw/insert-view"],
  ["areaSchedule", "draw/area-schedule"],
  ["openingSchedule", "draw/opening-schedule"],
  ["finishSchedule", "draw/finish-schedule"],
  ["quantities", "draw/schedules"],
  ["lotSheet", "draw/lot-sheet"],
  ["projectCheck", "draw/schedules"],
];

export const TOOLBAR_COMMANDS: readonly AppCommand[] = ENTRIES.map(command);

/** Groups in order, separated by a thin divider; ▾ menus open their variants. */
export const TOOLBAR_LAYOUT: BarLayout = [
  [
    "wall",
    menu("surfaces", "building/floor", ["slab", "floor"]),
    "ceiling",
    "roof",
    menu("stairs", "building/stair", ["stair", "ramp", "railing"]),
    menu("structure", "building/structure", [
      "pillar",
      "beam",
      "foundation",
      "column",
      "truss",
      "bracing",
    ]),
  ],
  ["door", "window", "opening"],
  ["room", "level"],
  ["terrain", "materials"],
  [
    "import",
    "furniture",
    menu("installations", "draw/outlet", ["outlet", "luminaire"]),
    menu("joinery", "building/joinery", ["cabinet", "countertop", "panel", "module"]),
  ],
  [
    menu("lines", "draw/line", [
      "line",
      "polyline",
      "arc",
      "spline",
      "freehand",
      "detailLine",
      "gridAxis",
    ]),
    menu("shapes", "draw/rectangle", [
      "rectangle",
      "circle",
      "polygon",
      "ellipse",
      "hatch",
      "region",
    ]),
  ],
  [
    menu("dimensions", "draw/dimension-linear", [
      "dimensionLinear",
      "dimensionAligned",
      "dimensionChain",
      "dimensionTotal",
      "dimensionAuto",
      "dimensionAngular",
      "dimensionRadius",
      "levelPlan",
      "levelSection",
    ]),
    menu("texts", "draw/text", ["text", "leader", "roomTag", "elementTag"]),
    menu("symbols", "draw/north", ["north", "scaleBar", "legend"]),
    "figures",
  ],
  [
    "section",
    "elevation",
    "sheet",
    menu("views", "draw/view", [
      "viewPlan",
      "viewSection",
      "viewElevation",
      "view3d",
      "viewDetail",
      "insertView",
    ]),
    menu("schedules", "draw/schedules", [
      "areaSchedule",
      "openingSchedule",
      "finishSchedule",
      "quantities",
      "lotSheet",
      "projectCheck",
    ]),
  ],
];
