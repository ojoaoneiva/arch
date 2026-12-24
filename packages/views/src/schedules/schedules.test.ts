import { DEFAULT_DOOR, DEFAULT_WINDOW, vec2, type Element, type Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { house, houseElements, id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { buildSchedule } from "./schedules.ts";
import { SCHEDULE_IDS, type ScheduleCell } from "./schedule-types.ts";

const keyOf = (cell: ScheduleCell | undefined): string =>
  typeof cell === "object" ? cell.key : String(cell);
const valueOf = (model: Model, schedule: "quantities" | "lotSheet", key: string) =>
  buildSchedule(model, schedule).rows.find((r) => keyOf(r[0]) === key)?.[1];

const at = (n: number, kind: string, props: Record<string, unknown>): Element => ({
  id: id(n),
  kind,
  levelId: LEVEL,
  props,
});

describe("schedules", () => {
  it("lists the rooms with their area, perimeter and a total", () => {
    const s = buildSchedule(house(), "areaSchedule");
    expect(s.columns[3]).toBe("schedule.column.area");
    expect(s.rows[0]?.slice(0, 5)).toEqual(["Térreo", "", "Sala", 18.67, 17.4]);
    expect(s.rows.at(-1)?.[3]).toBe(18.67);
  });

  it("groups openings of the same kind and size", () => {
    const model = modelOf([
      ...houseElements(),
      at(22, "door", { ...DEFAULT_DOOR, hostId: id(12), position: 1000 }),
      at(23, "window", { ...DEFAULT_WINDOW, hostId: id(13), position: 1000, width: 600 }),
    ]);
    const rows = buildSchedule(model, "openingSchedule").rows;
    const door = rows.find((r) => keyOf(r[0]) === "toolbar.door");
    expect(door?.[4]).toBe(2);
    expect(door?.[3]).toBe("");
    expect(rows.filter((r) => keyOf(r[0]) === "toolbar.window")).toHaveLength(2);
  });

  it("sums the walls, slabs and counts what is placed", () => {
    const model = house();
    expect(valueOf(model, "quantities", "schedule.item.wallLength")).toBeGreaterThan(17);
    expect(valueOf(model, "quantities", "schedule.item.slabArea")).toBe(20);
    expect(valueOf(model, "quantities", "toolbar.door")).toBe(1);
    expect(valueOf(model, "quantities", "toolbar.stair")).toBeUndefined();
    const withStructure = modelOf([
      at(40, "column", {
        position: vec2(0, 0),
        rotation: 0,
        shape: "circle",
        width: 200,
        depth: 200,
        height: 1000,
        baseOffset: 0,
        material: "concrete",
      }),
      at(41, "foundation", {
        position: vec2(0, 0),
        rotation: 0,
        width: 1000,
        depth: 1000,
        thickness: 500,
        top: -500,
      }),
    ]);
    expect(valueOf(withStructure, "quantities", "schedule.item.columnVolume")).toBe(0.03);
    expect(valueOf(withStructure, "quantities", "schedule.item.foundationVolume")).toBe(0.5);
  });

  it("fills the lot sheet from the terrain and the ground slabs", () => {
    expect(buildSchedule(house(), "lotSheet").rows).toEqual([]);
    const lot = [
      vec2(-5000, -5000),
      vec2(15_000, -5000),
      vec2(15_000, 15_000),
      vec2(-5000, 15_000),
    ];
    const model = modelOf([
      ...houseElements(),
      at(50, "terrain", {
        boundary: lot,
        points: [
          { x: 0, y: 0, z: -500 },
          { x: 10_000, y: 10_000, z: 1500 },
        ],
        interval: 500,
        setback: 2000,
      }),
    ]);
    expect(valueOf(model, "lotSheet", "schedule.item.lotArea")).toBe(400);
    expect(valueOf(model, "lotSheet", "schedule.item.buildableArea")).toBe(256);
    expect(valueOf(model, "lotSheet", "schedule.item.occupation")).toBe(5);
    expect(valueOf(model, "lotSheet", "schedule.item.heightDifference")).toBe(2);
  });

  it("adds up each finish over the rooms", () => {
    const elements = houseElements().map((e) =>
      e.kind === "room"
        ? { ...e, props: { ...e.props, finishes: { floor: "P1", baseboard: "R1" } } }
        : e,
    );
    const base = modelOf(elements);
    const model = {
      ...base,
      project: {
        ...base.project,
        finishes: [{ code: "P1", kind: "floor" as const, name: "Porcelanato" }],
      },
    };
    const rows = buildSchedule(model, "finishSchedule").rows;
    expect(rows[0]).toEqual(["P1", { key: "finish.floor" }, "Porcelanato", 18.67, "m²"]);
    expect(rows[1]).toEqual(["R1", { key: "finish.baseboard" }, "", 17.4, "m"]);
  });

  it("adds the library floor and wall finish of the rooms (M5B.21)", () => {
    const elements = houseElements().map((e) =>
      e.kind === "room"
        ? {
            ...e,
            props: {
              ...e.props,
              floorMaterial: "tile-48",
              wallMaterial: "white-paint",
              ceilingHeight: 2500,
            },
          }
        : e,
    );
    const rows = buildSchedule(modelOf(elements), "finishSchedule").rows;
    expect(rows).toContainEqual([
      "",
      { key: "finish.floor" },
      { key: "materials.tile-48" },
      18.67,
      "m²",
    ]);
    // 17.4 m of perimeter × 2.5 m.
    expect(rows).toContainEqual([
      "",
      { key: "finish.wall" },
      { key: "materials.white-paint" },
      43.5,
      "m²",
    ]);
  });

  it("sums the volume of each layer material over the walls (M5B.17)", () => {
    const masonry = valueOf(house(), "quantities", "schedule.item.layer.masonry");
    expect(Number(masonry)).toBeGreaterThan(0);
  });

  it("fills the lot sheet of a flat lot without setback", () => {
    const lot = [vec2(0, 0), vec2(10_000, 0), vec2(10_000, 10_000), vec2(0, 10_000)];
    const model = modelOf([
      at(51, "terrain", { boundary: lot, points: [], interval: 500, setback: 0 }),
    ]);
    const rows = buildSchedule(model, "lotSheet").rows.map((row) => keyOf(row[0]));
    expect(rows).not.toContain("schedule.item.buildableArea");
    expect(valueOf(model, "lotSheet", "schedule.item.heightDifference")).toBe(0);
    expect(valueOf(model, "lotSheet", "schedule.item.occupation")).toBe(0);
  });

  it("builds every schedule of an empty model", () => {
    for (const scheduleId of SCHEDULE_IDS)
      expect(buildSchedule(modelOf([]), scheduleId).columns.length).toBeGreaterThan(0);
  });
});
