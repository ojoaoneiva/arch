import {
  newElementId,
  newLevelId,
  newSheetId,
  newViewId,
  createModel,
  type Element,
  type Finish,
  type Model,
  type Sheet,
  type View,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { elementFields, fieldCommand } from "./element-fields.ts";
import { finishChange, finishFields } from "./finish-fields.ts";
import { propertyChange } from "./property-change.ts";
import { infoChange, infoFields, sheetChange, sheetFields } from "./sheet-fields.ts";
import { viewChange, viewFields, viewNote } from "./view-fields.ts";
import { isAddViewOption, sortedSheets } from "./saved-views.ts";

const levelId = newLevelId();

const plan: View = {
  id: newViewId(),
  name: "Planta elétrica",
  kind: "plan",
  levelId,
  template: "electrical",
  style: "technical",
  scale: 50,
  hidden: [],
};

const section: View = {
  ...plan,
  id: newViewId(),
  name: "Corte A",
  kind: "section",
  line: { a: { x: 0, y: 0 }, b: { x: 1000, y: 0 } },
  depth: 5000,
};

const sheet: Sheet = {
  id: newSheetId(),
  number: "E01",
  name: "Elétrica",
  size: "A1",
  viewports: [{ view: plan.id, center: { x: 300, y: 300 } }],
  revision: "R00",
  date: "2026-12-22",
};

const keys = (fields: readonly { readonly key: string }[]): string[] => fields.map((f) => f.key);

const withViews = (): Model => {
  const model = createModel({ id: "p" as never, name: "Casa" });
  return { ...model, views: new Map([[plan.id, plan]]), sheets: new Map([[sheet.id, sheet]]) };
};

describe("view properties", () => {
  it("shows the template only on plans and the depth only on sections", () => {
    expect(keys(viewFields(plan))).toContain("template");
    expect(keys(viewFields(plan))).not.toContain("depth");
    expect(keys(viewFields(section))).toContain("depth");
    expect(keys(viewFields(section))).not.toContain("template");
    expect(viewFields({ ...section, depth: undefined }).find((f) => f.key === "depth")?.value).toBe(
      0,
    );
  });

  it("turns each edit into a new view, refusing bad values", () => {
    expect(viewChange(plan, "name", "  Térreo ")?.name).toBe("Térreo");
    expect(viewChange(plan, "name", " ")).toBeUndefined();
    expect(viewChange(plan, "scale", "100")?.scale).toBe(100);
    expect(viewChange(plan, "scale", "x")).toBeUndefined();
    expect(viewChange(plan, "template", "lighting")?.template).toBe("lighting");
    expect(viewChange(plan, "template", "nope")).toBeUndefined();
    expect(viewChange(plan, "style", "executive")?.style).toBe("executive");
    expect(viewChange(plan, "style", "nope")).toBeUndefined();
    expect(viewChange(section, "depth", "2500")?.depth).toBe(2500);
    expect(viewChange(section, "depth", "-1")).toBeUndefined();
    const hidden = viewChange(plan, "hide.furniture", "hidden");
    expect(hidden?.hidden).toEqual(["furniture"]);
    expect(
      hidden === undefined ? undefined : viewChange(hidden, "hide.furniture", "shown")?.hidden,
    ).toEqual([]);
    expect(viewChange(plan, "hide.nope", "hidden")).toBeUndefined();
    expect(viewChange(plan, "unknown", "1")).toBeUndefined();
  });
});

describe("sheet properties", () => {
  it("lists sheet data, its viewports and the views to add", () => {
    const fields = sheetFields(withViews(), sheet);
    expect(keys(fields)).toEqual([
      "number",
      "name",
      "revision",
      "date",
      "size",
      "issueRevision",
      "viewport.0.view",
      "viewport.0.x",
      "viewport.0.y",
      "add",
    ]);
  });

  it("moves, swaps, removes and adds viewports", () => {
    expect(sheetChange(sheet, "viewport.0.x", "410")?.viewports[0]?.center).toEqual({
      x: 410,
      y: 300,
    });
    expect(sheetChange(sheet, "viewport.0.y", "x")).toBeUndefined();
    const issued = sheetChange(sheet, "issueRevision", "  Layout da cozinha ");
    expect(issued?.revision).toBe("R01");
    expect(issued?.revisions).toEqual([
      { code: "R01", date: sheet.date, description: "Layout da cozinha" },
    ]);
    expect(sheetChange(sheet, "issueRevision", "  ")).toBeUndefined();
    const full = {
      ...sheet,
      revisions: Array.from({ length: 50 }, () => ({ code: "R", date: "", description: "x" })),
    };
    expect(sheetChange(full, "issueRevision", "mais")).toBeUndefined();
    expect(sheetChange(sheet, "viewport.0.z", "1")).toBeUndefined();
    expect(sheetChange(sheet, "viewport.3.x", "1")).toBeUndefined();
    expect(sheetChange(sheet, "viewport.0.view", section.id)?.viewports[0]?.view).toBe(section.id);
    expect(sheetChange(sheet, "viewport.0.view", "")?.viewports).toHaveLength(0);
    expect(sheetChange(sheet, "add", section.id)?.viewports).toHaveLength(2);
    expect(sheetChange(sheet, "add", "")).toBeUndefined();
  });

  it("changes size and texts", () => {
    expect(sheetChange(sheet, "size", "A3")?.size).toBe("A3");
    expect(sheetChange(sheet, "size", "B5")).toBeUndefined();
    expect(sheetChange(sheet, "revision", " R01 ")?.revision).toBe("R01");
    expect(sheetChange(sheet, "other", "x")).toBeUndefined();
  });

  it("edits the title-block data of the project", () => {
    expect(keys(infoFields(undefined))).toContain("info.office");
    expect(infoChange(undefined, "info.client", " Ana ")?.client).toBe("Ana");
    expect(infoChange(undefined, "info.nope", "x")).toBeUndefined();
  });

  it("sorts sheets by number and knows the add-view options", () => {
    const second = { ...sheet, id: newSheetId(), number: "E00" };
    const model = {
      ...withViews(),
      sheets: new Map([
        [sheet.id, sheet],
        [second.id, second],
      ]),
    };
    expect(sortedSheets(model).map((s) => s.number)).toEqual(["E00", "E01"]);
    expect(isAddViewOption("ceiling")).toBe(true);
    expect(isAddViewOption("section")).toBe(false);
  });
});

describe("finishes", () => {
  const list: readonly Finish[] = [{ code: "P1", kind: "floor", name: "Porcelanato" }];

  it("adds finishes with the next free code of their kind", () => {
    expect(keys(finishFields(list))).toEqual(["finish.0.code", "finish.0.name", "finish.add"]);
    expect(finishChange(list, "finish.add", "floor")?.[1]?.code).toBe("P2");
    expect(finishChange(list, "finish.add", "baseboard")?.[1]?.code).toBe("RD1");
    expect(finishChange(list, "finish.add", "")).toBeUndefined();
  });

  it("renames, recodes and removes finishes", () => {
    expect(finishChange(list, "finish.0.name", " Madeira ")?.[0]?.name).toBe("Madeira");
    expect(finishChange(list, "finish.0.code", "P9")?.[0]?.code).toBe("P9");
    expect(finishChange(list, "finish.0.code", "")).toEqual([]);
    expect(finishChange(list, "finish.0.kind", "x")).toBeUndefined();
    expect(finishChange(list, "finish.5.name", "x")).toBeUndefined();
  });
});

describe("room and device fields", () => {
  const model = createModel({ id: "p" as never, name: "Casa" });
  const element = (kind: string, props: Readonly<Record<string, unknown>>): Element => ({
    id: newElementId(),
    kind,
    levelId,
    props,
  });

  it("edits room finishes as nested codes", () => {
    const room = element("room", {
      name: "Sala",
      number: "1",
      ceilingFinish: "drop",
      floorLevel: -20,
    });
    const fields = elementFields(model, room);
    expect(fields.find((f) => f.key === "ceilingFinish")?.value).toBe("drop");
    expect(fields.find((f) => f.key === "floorLevel")?.value).toBe(-20);
    expect(fields.find((f) => f.key === "ceilingHeight")?.value).toBe(2600);
    const floor = fields.find((f) => f.key === "finishes.floor");
    expect(floor?.value).toBe("");
    const coded = element("room", { name: "Sala", number: "1", finishes: { floor: "P1" } });
    expect(elementFields(model, coded).find((f) => f.key === "finishes.floor")?.value).toBe("P1");
    expect(floor === undefined ? undefined : fieldCommand(room, floor, "P2")).toBeDefined();
  });

  it("lists the symbols of the device's system and keeps the last one as default", () => {
    const light = element("device", {
      system: "lighting",
      symbol: "pendant",
      height: 2600,
      circuit: "2",
      note: "",
    });
    const fields = elementFields(model, light);
    const symbols = fields.find((f) => f.key === "symbol")?.options?.map((o) => o.value) ?? [];
    expect(symbols).toContain("spot-round");
    expect(symbols).not.toContain("outlet-low");
    expect(fields.find((f) => f.key === "voltage")?.value).toBe(127);
    const voltage = fields.find((f) => f.key === "voltage");
    const command = voltage === undefined ? undefined : fieldCommand(light, voltage, "220");
    expect(command).toBeDefined();
    expect(propertyChange([light], fields, "symbol", "sconce").defaults).toEqual({
      lightingSymbol: "sconce",
    });
    const outlet = { ...light, props: { ...light.props, system: "electrical" } };
    expect(propertyChange([outlet], fields, "symbol", "outlet-low").defaults).toEqual({
      electricalSymbol: "outlet-low",
    });
    expect(propertyChange([outlet], fields, "circuit", "3").defaults).toBeUndefined();
  });
});

describe("what a drawing style brings (M10.24)", () => {
  it("offers the background only where the style has one", () => {
    expect(keys(viewFields(plan))).not.toContain("background");
    const soft = { ...plan, style: "soft" } as const;
    expect(keys(viewFields(soft))).toContain("background");
    expect(viewChange(soft, "background", "no")?.plainBackground).toBe(true);
  });

  it("brings the levels below with Sálvia and takes them with it", () => {
    const sage = viewChange(plan, "style", "sage") ?? plan;
    expect(sage.showBelow).toBe(true);
    expect(viewNote({ ...sage, plainBackground: true })).toBe("views.note.sageBackground");
    expect(viewChange(sage, "style", "soft")?.showBelow).toBeUndefined();
  });

  it("opens a Brutalista section in perspective, which has no depth to set", () => {
    const brutalist = viewChange(section, "style", "brutalist") ?? section;
    expect(brutalist.perspective).toEqual({});
    expect(keys(viewFields(brutalist))).not.toContain("depth");
    expect(viewChange(brutalist, "style", "technical")?.perspective).toBeUndefined();
    const placed = { ...brutalist, perspective: { distance: 9000 } };
    expect(viewChange(placed, "style", "technical")?.perspective).toEqual({ distance: 9000 });
    expect(viewChange(brutalist, "projection", "orthographic")?.perspective).toBeUndefined();
  });
});
