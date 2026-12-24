/**
 * Quadro de áreas, esquadrias and acabamentos (M5.3). Room areas come from the region the walls
 * enclose around each room (as on the plan); openings are grouped by kind and size, the way a
 * schedule of doors and windows is counted; finishes add up the quantities of the plan legend
 * (M3.8) over every level.
 */
import {
  DEFAULT_WALL_HEIGHT,
  DOOR,
  FINISH_KINDS,
  ROOM,
  WALL_OPENING,
  WINDOW,
  type Element,
  type Model,
  type RoomProps,
} from "@grafita/core";
import { area } from "@grafita/geometry";
import { roomRegion } from "../bim/room-region.ts";
import { finishQuantities } from "../sheet/legends.ts";
import {
  column,
  label,
  levelName,
  levelOrder,
  perimeter,
  round2,
  type Schedule,
  type ScheduleCell,
} from "./schedule-types.ts";

const ofKind = (model: Model, kinds: ReadonlySet<string>): Element[] =>
  [...model.elements.values()].filter((e) => kinds.has(e.kind));

export const areaSchedule = (model: Model): Schedule => {
  const rooms = ofKind(model, new Set([ROOM])).sort(
    (a, b) => levelOrder(model, a.levelId) - levelOrder(model, b.levelId),
  );
  let total = 0;
  const rows = rooms.map((room): ScheduleCell[] => {
    const p = room.props as unknown as RoomProps;
    const region = roomRegion(model, room);
    const m2 = region === undefined ? 0 : round2(area(region) / 1e6);
    total += m2;
    const length = region === undefined ? 0 : round2(perimeter(region) / 1000);
    return [levelName(model, room.levelId), p.number, p.name, m2, length];
  });
  const columns = ["level", "number", "room", "area", "perimeter"].map(column);
  return {
    id: "areaSchedule",
    columns,
    rows: [...rows, [label("schedule.total"), "", "", round2(total), ""]],
  };
};

const OPENINGS = new Set([DOOR, WINDOW, WALL_OPENING]);

export const openingSchedule = (model: Model): Schedule => {
  const groups = new Map<string, { cells: ScheduleCell[]; count: number }>();
  for (const e of ofKind(model, OPENINGS)) {
    const width = Number(e.props["width"]);
    const height = Number(e.props["height"]);
    const sill = typeof e.props["sill"] === "number" ? e.props["sill"] : "";
    const key = `${e.kind}|${String(width)}|${String(height)}|${String(sill)}`;
    const group = groups.get(key) ?? {
      cells: [label(`toolbar.${e.kind}`), width, height, sill],
      count: 0,
    };
    groups.set(key, { ...group, count: group.count + 1 });
  }
  const rows = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
    .map(([, g]) => [...g.cells, g.count]);
  const columns = ["kind", "width", "height", "sill", "count"].map(column);
  return { id: "openingSchedule", columns, rows };
};

/**
 * The library materials the rooms take (M5B.21): the floor by the room's area, the wall finish
 * by its perimeter times the ceiling height (openings not deducted, as in Quantitativos).
 */
const libraryRows = (model: Model): ScheduleCell[][] => {
  const totals = new Map<string, number>();
  const add = (key: string, value: number): void => {
    totals.set(key, (totals.get(key) ?? 0) + value);
  };
  for (const room of ofKind(model, new Set([ROOM]))) {
    const p = room.props as unknown as RoomProps;
    const region = roomRegion(model, room);
    if (region === undefined) continue;
    if (p.floorMaterial !== undefined) add(`floor:${p.floorMaterial}`, area(region) / 1e6);
    const height = p.ceilingHeight ?? DEFAULT_WALL_HEIGHT;
    if (p.wallMaterial !== undefined)
      add(`wall:${p.wallMaterial}`, (perimeter(region) * height) / 1e6);
  }
  return [...totals].map(([key, value]) => {
    const [kind = "", id = ""] = key.split(":");
    return ["", label(`finish.${kind}`), label(`materials.${id}`), round2(value), "m²"];
  });
};

export const finishSchedule = (model: Model): Schedule => {
  const totals = new Map<string, number>();
  for (const levelId of model.levels.keys()) {
    for (const [key, { value }] of finishQuantities(model, { levelId }))
      totals.set(key, (totals.get(key) ?? 0) + value);
  }
  const names = new Map((model.project.finishes ?? []).map((f) => [`${f.kind}:${f.code}`, f.name]));
  const order = (key: string): number => FINISH_KINDS.indexOf(key.split(":")[0] as never);
  const rows = [...totals.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([key, value]): ScheduleCell[] => {
      const [kind = "", code = ""] = key.split(":");
      const unit = kind === "baseboard" ? "m" : "m²";
      return [code, label(`finish.${kind}`), names.get(key) ?? "", round2(value), unit];
    });
  const columns = ["code", "kind", "name", "quantity", "unit"].map(column);
  return { id: "finishSchedule", columns, rows: [...rows, ...libraryRows(model)] };
};
