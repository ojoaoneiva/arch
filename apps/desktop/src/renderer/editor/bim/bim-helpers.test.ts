import {
  createModel,
  DEFAULT_DOOR,
  DEFAULT_WINDOW,
  newElementId,
  newProjectId,
  STANDARD_TYPES,
  vec2,
  WALL_TYPE_MASONRY_15,
  type Element,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { commonPhase, elementFields, fieldCommand, phaseCommand } from "./element-fields.ts";
import { elevationMetres, newLevelCommand, sortedLevels, STOREY_HEIGHT } from "./levels.ts";
import { PHASE_FILTERS, phasesOf } from "./phase-filter.ts";
import { propertyChange } from "./property-change.ts";
import {
  environmentInput,
  INITIAL_VIEW3D,
  liveStyle,
  maquetteKind,
  midMonthDay,
  passableOf,
  shownStyle,
  sunVector,
} from "./view3d-options.ts";

const levelId = "level" as LevelId;
const model = createModel({ id: newProjectId(), name: "Casa" }, STANDARD_TYPES);
const element = (kind: string, props: Record<string, unknown>, phase?: "existing"): Element => ({
  id: newElementId(),
  kind,
  levelId,
  props,
  ...(phase === undefined ? {} : { phase }),
});

const wall = element("wall", {
  start: vec2(0, 0),
  end: vec2(4000, 0),
  typeId: WALL_TYPE_MASONRY_15,
  height: 2800,
  baseOffset: 0,
  alignment: "center",
});
const keys = (e: Element): string[] => elementFields(model, e).map((f) => f.key);

describe("element fields", () => {
  it("lists the building properties of each kind", () => {
    expect(keys(wall)).toEqual([
      "typeId",
      "length",
      "height",
      "baseOffset",
      "alignment",
      "start.x",
      "start.y",
      "end.x",
      "end.y",
    ]);
    expect(elementFields(model, wall)[0]?.options?.map((o) => o.label)).toContain(
      "types.wall.masonry15",
    );
    expect(keys(element("door", { ...DEFAULT_DOOR }))).toContain("hinge");
    expect(keys(element("window", { ...DEFAULT_WINDOW }))).toContain("sill");
    expect(keys(element("floor", { thickness: 20, offset: 0 }))).toEqual(["thickness", "offset"]);
    expect(keys(element("room", { name: "Sala", number: 3 })).slice(0, 2)).toEqual([
      "name",
      "number",
    ]);
    expect(keys(element("room", { name: "Sala", number: 3 }))).toContain("finishes.floor");
    expect(elementFields(model, element("room", { name: "Sala", number: 3 }))[1]?.value).toBe("");
    expect(keys(element("line", {}))).toEqual([]);
  });

  it("lists furniture parameters, for unknown families too", () => {
    const sofa = element("furniture", { family: "sofa", params: { seats: 2 } });
    expect(keys(sofa)).toContain("params.seats");
    expect(keys(element("furniture", { family: "nope" }))).toEqual(["family", "elevation"]);
    const seats = elementFields(model, sofa).find((f) => f.key === "params.seats");
    const command = seats === undefined ? undefined : fieldCommand(sofa, seats, "3");
    expect(command?.type).toBe("element.set-props");
  });

  it("turns edits into commands and refuses text in number fields", () => {
    const [, height] = elementFields(model, wall);
    if (height === undefined) throw new Error("no height");
    expect(fieldCommand(wall, height, "abc")).toBeUndefined();
    expect(fieldCommand(wall, height, "2,5")?.type).toBe("element.set-props");
  });

  it("reads and sets the phase of a selection", () => {
    const existing = element("wall", {}, "existing");
    expect(commonPhase([wall])).toBe("new");
    expect(commonPhase([wall, existing])).toBeUndefined();
    expect(phaseCommand([wall], "demolished")).toBeDefined();
    expect(phaseCommand([wall], "nonsense")).toBeUndefined();
  });
});

describe("property change", () => {
  const fields = elementFields(model, wall);

  it("makes a wall edit the default for the next wall", () => {
    expect(propertyChange([wall], fields, "height", "3000").defaults).toEqual({ wallHeight: 3000 });
    expect(propertyChange([wall], fields, "alignment", "left").defaults).toEqual({
      wallAlignment: "left",
    });
    expect(propertyChange([wall], fields, "typeId", WALL_TYPE_MASONRY_15).defaults).toEqual({
      wallTypeId: WALL_TYPE_MASONRY_15,
    });
    expect(propertyChange([wall], fields, "baseOffset", "10").defaults).toBeUndefined();
  });

  it("changes phases of many elements and ignores unknown fields", () => {
    expect(propertyChange([wall, wall], [], "phase", "existing").command).toBeDefined();
    expect(propertyChange([wall, wall], [], "height", "1").command).toBeUndefined();
    expect(propertyChange([wall], fields, "nope", "1").command).toBeUndefined();
    const floor = element("floor", { thickness: 20, offset: 0 });
    const change = propertyChange([floor], elementFields(model, floor), "thickness", "30");
    expect(change).toMatchObject({ defaults: undefined });
    expect(change.command).toBeDefined();
  });
});

describe("levels", () => {
  it("adds levels one storey above the highest", () => {
    const empty = createModel({ id: newProjectId(), name: "x" });
    const first = newLevelCommand(empty, (n) => `L${String(n)}`);
    expect(first.level).toMatchObject({ name: "L0", elevation: 0 });
    const withLevel = { ...empty, levels: new Map([[first.level.id, first.level]]) };
    const second = newLevelCommand(withLevel, String).level;
    expect(second.elevation).toBe(STOREY_HEIGHT);
    expect(sortedLevels(withLevel)).toEqual([first.level]);
    expect(elevationMetres(second)).toBe(2.92);
  });
});

describe("3D view settings and phase filters", () => {
  it("puts the sun up by day and away when off or at night", () => {
    expect(midMonthDay(1)).toBe(15);
    expect(sunVector(model, INITIAL_VIEW3D)?.z).toBeGreaterThan(0);
    expect(sunVector(model, { ...INITIAL_VIEW3D, sun: false })).toBeUndefined();
    const north = { ...model, project: { ...model.project, latitude: 80, north: 1 } };
    expect(sunVector(north, { ...INITIAL_VIEW3D, month: 12, hour: 6 })).toBeUndefined();
  });

  it("hands the live view the sun below the horizon at night, the weather and the wind", () => {
    const day = environmentInput(model, INITIAL_VIEW3D);
    expect(day.weather).toBe("clear");
    expect(day.wind).toBe(0);
    expect(day.sun.z).toBeGreaterThan(0);
    const night = environmentInput(model, {
      ...INITIAL_VIEW3D,
      hour: 23,
      weather: "rain",
      wind: 0.6,
    });
    expect(night.sun.z).toBeLessThan(0);
    expect(night).toMatchObject({ weather: "rain", wind: 0.6 });
    // Shadows off: a soft fixed sun, never the night.
    expect(
      environmentInput(model, { ...INITIAL_VIEW3D, sun: false, hour: 23 }).sun.z,
    ).toBeGreaterThan(0);
  });

  it("opens a view saved in wireframe, which is gone, in the default grey (M10.14)", () => {
    expect(shownStyle("wireframe")).toBe("grey");
    expect(shownStyle("model-paper")).toBe("model-paper");
  });

  it("draws the paper maquette live, unless it is cut or in axonometric (M10.16)", () => {
    const paper = { ...INITIAL_VIEW3D, style: "model-paper" } as const;
    expect(liveStyle(paper)).toBe(true);
    expect(liveStyle({ ...paper, projection: "orthographic" })).toBe(false);
    expect(liveStyle({ ...paper, cut: { direction: "horizontal", position: 0 } })).toBe(false);
    expect(liveStyle({ ...paper, style: "realistic" })).toBe(true);
    expect(liveStyle(INITIAL_VIEW3D)).toBe(false);
    expect(maquetteKind("model-wood")).toBe("wood");
    expect(maquetteKind("grey")).toBeUndefined();
  });

  it("walks through doors only", () => {
    const door = element("door", {});
    const elements = new Map([
      [wall.id, wall],
      [door.id, door],
    ]);
    expect([...passableOf({ ...model, elements })]).toEqual([door.id]);
  });

  it("maps each filter to the phases it shows", () => {
    expect(PHASE_FILTERS.map((f) => phasesOf(f)?.size)).toEqual([undefined, 2, 2]);
  });
});
