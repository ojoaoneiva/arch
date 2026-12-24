// M5B: how Properties lays out fields, what the active tool shows, and element titles.
import {
  createModel,
  newElementId,
  newProjectId,
  STANDARD_TYPES,
  vec2,
  WALL_TYPE_MASONRY_15,
  type Element,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { INITIAL_DEFAULTS } from "../tools/bim/bim-defaults.ts";
import { elementFields, fieldCommand } from "./element-fields.ts";
import { elementTitle } from "./element-title.ts";
import { laidOut } from "./field-layout.ts";
import { filterOf, phasesOf } from "./phase-filter.ts";
import { toolChange, toolPanel } from "./tool-fields.ts";

const levelId = "level" as LevelId;
const model = createModel({ id: newProjectId(), name: "Casa" }, STANDARD_TYPES);
const element = (kind: string, props: Record<string, unknown>): Element => ({
  id: newElementId(),
  kind,
  levelId,
  props,
});
const wall = element("wall", {
  start: vec2(0, 0),
  end: vec2(4000, 0),
  typeId: WALL_TYPE_MASONRY_15,
  height: 2800,
  baseOffset: 0,
  alignment: "center",
});
const t = (key: string, values?: Readonly<Record<string, string>>): string =>
  values === undefined ? key : `${key}:${Object.values(values).join(",")}`;

describe("field layout", () => {
  it("puts the type on a card, sizes in sections with units, modules in their own", () => {
    const fields = laidOut("wall", elementFields(model, wall));
    expect(fields.find((f) => f.key === "typeId")?.picker).toBe(true);
    expect(fields.find((f) => f.key === "height")).toMatchObject({
      section: "geometry",
      unit: "mm",
    });
    expect(fields.find((f) => f.key === "start.x")).toMatchObject({
      section: "position",
      unit: "mm",
    });
    const door = laidOut("door", [{ key: "height", labelKey: "h", kind: "number", value: 1 }]);
    expect(door[0]?.section).toBe("dimensions");
    const module = laidOut("joinery", [
      { key: "modules.1.width", labelKey: "w", kind: "number", value: 1 },
      { key: "finishes.floor", labelKey: "f", kind: "text", value: "" },
      { key: "params.seats", labelKey: "s", kind: "number", value: 2 },
      { key: "custom", labelKey: "c", kind: "text", value: "", section: "mine" },
    ]);
    expect(module.map((f) => f.section)).toEqual(["module", "finishes", "dimensions", "mine"]);
    expect(module[0]?.sectionValues).toEqual({ n: "2" });
    expect(module[2]?.unit).toBeUndefined();
  });

  it("moves the wall's end when its length changes, along the wall", () => {
    const length = elementFields(model, wall).find((f) => f.key === "length");
    expect(length?.value).toBe(4000);
    const command = length === undefined ? undefined : fieldCommand(wall, length, "2500");
    expect(command?.type).toBe("element.set-props");
    expect(length?.update?.(-1)).toBeUndefined();
    const endX = elementFields(model, wall).find((f) => f.key === "end.x");
    expect(endX === undefined ? undefined : fieldCommand(wall, endX, "3000")).toBeDefined();
  });
});

describe("tool panel", () => {
  it("lists every symbol in blocks for the Símbolos tool (M5B.16)", () => {
    const symbols = toolPanel("symbols", model, INITIAL_DEFAULTS, levelId);
    const picker = symbols?.fields[0];
    expect(picker).toMatchObject({ key: "symbol", picker: true, value: "outlet-mid" });
    const groups = new Set(picker?.options?.map((o) => o.group));
    expect([...groups]).toEqual([
      "symbols.group.electrical",
      "symbols.group.lighting",
      "symbols.group.finish",
    ]);
    expect(toolChange("symbols", INITIAL_DEFAULTS, "symbol", "pendant")).toEqual({
      symbol: "pendant",
    });
  });

  it("shows what the next wall, door and cabinet will be, and edits the defaults", () => {
    const panel = toolPanel("wall", model, INITIAL_DEFAULTS, levelId);
    expect(panel?.titleKey).toBe("toolbar.wall");
    expect(panel?.fields.map((f) => f.key)).toEqual(["typeId", "height", "alignment"]);
    expect(toolChange("wall", INITIAL_DEFAULTS, "height", "3000")).toEqual({ wallHeight: 3000 });
    expect(toolChange("wall", INITIAL_DEFAULTS, "height", "x")).toBeUndefined();
    expect(toolChange("wall", INITIAL_DEFAULTS, "alignment", "left")).toEqual({
      wallAlignment: "left",
    });
    expect(toolChange("wall", INITIAL_DEFAULTS, "typeId", "t")).toEqual({ wallTypeId: "t" });
    const door = toolChange("door", INITIAL_DEFAULTS, "width", "900");
    expect(door?.door?.width).toBe(900);
    expect(toolChange("door", INITIAL_DEFAULTS, "operation", "sliding")?.door?.operation).toBe(
      "sliding",
    );
    expect(toolChange("window", INITIAL_DEFAULTS, "sill", "0")).toBeUndefined();
    const cabinet = toolPanel("cabinet", model, INITIAL_DEFAULTS, levelId);
    expect(cabinet?.fields[0]).toMatchObject({ key: "preset", picker: true });
    expect(toolChange("cabinet", INITIAL_DEFAULTS, "preset", "wardrobe")).toEqual({
      joinery: "wardrobe",
    });
    expect(toolChange("furniture", INITIAL_DEFAULTS, "family", "bed")).toEqual({ family: "bed" });
    expect(toolPanel("furniture", model, INITIAL_DEFAULTS, levelId)?.titleKey).toBe(
      "furniture.sofa",
    );
    expect(toolChange("luminaire", INITIAL_DEFAULTS, "symbol", "s")).toEqual({
      lightingSymbol: "s",
    });
    expect(toolChange("outlet", INITIAL_DEFAULTS, "symbol", "s")).toEqual({
      electricalSymbol: "s",
    });
    expect(toolChange("outlet", INITIAL_DEFAULTS, "height", "1")).toBeUndefined();
    expect(toolChange("furniture", INITIAL_DEFAULTS, "x", "1")).toBeUndefined();
    expect(toolChange("cabinet", INITIAL_DEFAULTS, "x", "1")).toBeUndefined();
    expect(toolPanel("line", model, INITIAL_DEFAULTS, levelId)).toBeUndefined();
    expect(toolPanel(undefined, model, INITIAL_DEFAULTS, levelId)).toBeUndefined();
    expect(toolChange(undefined, INITIAL_DEFAULTS, "x", "1")).toBeUndefined();
  });
});

describe("element title", () => {
  it("names an element by what it is, its own name or its family", () => {
    expect(elementTitle(wall, (key) => (key === "toolbar.wall" ? "Parede" : key))).toBe("Parede");
    expect(elementTitle(element("furniture", { family: "bed" }), t)).toBe("furniture.bed");
    expect(elementTitle(element("joinery", { name: "Balcão" }), t)).toBe("Balcão");
    expect(elementTitle(element("room", { name: " " }), t)).toBe("toolbar.room");
    expect(elementTitle(element("device", { symbol: "spot" }), t)).toBe("symbol.spot");
    expect(elementTitle(element("dimension", {}), t)).toBe("toolbar.menu.dimensions");
    expect(elementTitle(element("block-insert", {}), t)).toBe("panel.blocks");
    expect(elementTitle(element("object3d", { name: "Vaso" }), t)).toBe("Vaso");
    expect(elementTitle(element("unknown", {}), (key) => key)).toBe("properties.element");
  });
});

describe("phase filter", () => {
  it("finds the filter of the phases shown", () => {
    expect(filterOf(phasesOf("demolition"))).toBe("demolition");
    expect(filterOf(undefined)).toBe("all");
    expect(filterOf(new Set())).toBe("all");
  });
});
