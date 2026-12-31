import {
  BIM_ELEMENT_DEFINITIONS,
  createDefinitionRegistry,
  createDocument,
  createModel,
  DEFAULT_INK,
  mm,
  newLevelId,
  newProjectId,
  newViewId,
  type View,
} from "@grafita/core";
import { inkOfView } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { inkCommand, inkFields } from "./ink-fields.ts";

const levelId = newLevelId();

const view = (name: string, patch: Partial<View> = {}): View => ({
  id: newViewId(),
  name,
  kind: "plan",
  levelId,
  template: "general",
  style: "monochrome",
  scale: 50,
  hidden: [],
  ...patch,
});

const blue = view("Azul");
const own = view("Rosa", { ink: { color: "#b57b93", fill: 1 } });
const opened = () => {
  const model = createModel({ id: newProjectId(), name: "Casa" });
  const registry = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!registry.ok) throw new Error(registry.error.code);
  return createDocument(
    {
      ...model,
      levels: new Map([
        [levelId, { id: levelId, name: "Térreo", elevation: mm(0), height: mm(2800) }],
      ]),
      views: new Map([
        [blue.id, blue],
        [own.id, own],
      ]),
    },
    { registry: registry.value },
  );
};

describe("the Monocromático colour (M10.28)", () => {
  it("shows its fields, with the default blue in an old project", () => {
    const model = opened().model();
    expect(inkFields(model, undefined).map((f) => f.key)).toEqual(["ink.color", "ink.fill"]);
    expect(inkFields(model, blue).map((f) => f.value)).toEqual([DEFAULT_INK.color, "0", "no"]);
    expect(inkFields(model, own).map((f) => f.value)).toEqual(["#b57b93", "1", "yes"]);
  });

  it("changes every view of the project but those with a colour of their own, and undoes", () => {
    const doc = opened();
    const command = inkCommand(doc.model(), blue, "ink.color", "#1F6F5C");
    expect(command === undefined ? undefined : doc.execute(command).ok).toBe(true);
    expect(inkOfView(doc.model(), doc.model().views.get(blue.id)).color).toBe("#1f6f5c");
    expect(inkOfView(doc.model(), doc.model().views.get(own.id)).color).toBe("#b57b93");
    doc.undo();
    expect(inkOfView(doc.model(), blue)).toEqual(DEFAULT_INK);
  });

  it("gives a view its own colour and takes it back", () => {
    const doc = opened();
    const run = (v: View, key: string, raw: string) => {
      const command = inkCommand(doc.model(), v, key, raw);
      if (command !== undefined) doc.execute(command);
      return doc.model().views.get(v.id) as View;
    };
    const alone = run(blue, "ink.own", "yes");
    expect(alone.ink).toEqual(DEFAULT_INK);
    expect(run(alone, "ink.fill", "1").ink?.fill).toBe(1);
    expect(doc.model().project.ink).toBeUndefined();
    expect(run(alone, "ink.own", "no").ink).toBeUndefined();
  });

  it("refuses what is not a colour or a fill", () => {
    const model = opened().model();
    for (const [key, raw] of [
      ["ink.color", "blue"],
      ["ink.color", "#12"],
      ["ink.fill", "2"],
      ["ink.fill", ""],
      ["name", "x"],
    ] as const)
      expect(inkCommand(model, blue, key, raw)).toBeUndefined();
  });
});
