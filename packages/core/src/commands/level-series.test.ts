import { describe, expect, it } from "vitest";
import { BIM_ELEMENT_DEFINITIONS } from "../bim/bim-elements.ts";
import { DEFAULT_DOOR } from "../bim/openings.ts";
import { STANDARD_TYPES, WALL_TYPE_MASONRY_15 } from "../model/standard-types.ts";
import { createModel, type Element } from "../model/model.ts";
import { createDocument } from "../document.ts";
import type { ElementId, LevelId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { uid } from "../testing/support.ts";
import type { Millimeters } from "../units.ts";
import { vec2 } from "../vector.ts";
import { addElements } from "./bulk-element-commands.ts";
import { addLevel, removeLevel } from "./level-commands.ts";
import { detachLevel, seriesOf, seriesSource, setLevelRepeats } from "./level-series.ts";

const [ground, typical, second, third] = [1, 2, 3, 4].map((n) => uid(n) as LevelId) as [
  LevelId,
  LevelId,
  LevelId,
  LevelId,
];
const wall: Element = {
  id: uid(10) as ElementId,
  kind: "wall",
  levelId: typical,
  props: {
    start: vec2(0, 0),
    end: vec2(4000, 0),
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  },
};
const door: Element = {
  id: uid(11) as ElementId,
  kind: "door",
  levelId: typical,
  props: { ...DEFAULT_DOOR, hostId: wall.id, position: 1000 },
};

const setup = () => {
  const registry = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!registry.ok) throw new Error("registry");
  const doc = createDocument(createModel({ id: uid(99) as never, name: "Ed" }, STANDARD_TYPES), {
    registry: registry.value,
  });
  for (const [i, id] of [ground, typical, second, third].entries())
    doc.execute(addLevel({ id, name: `N${String(i)}`, elevation: (i * 3000) as Millimeters }));
  doc.execute(addElements([wall, door]));
  return doc;
};

describe("pavimento tipo (M5C.8, ADR-055)", () => {
  it("makes levels repeat a source, which then cannot be removed", () => {
    const doc = setup();
    expect(doc.execute(setLevelRepeats(third, typical)).ok).toBe(true);
    expect(doc.execute(setLevelRepeats(second, typical)).ok).toBe(true);
    expect(seriesOf(doc.model(), typical)).toEqual([second, third]);
    expect(seriesSource(doc.model(), third)).toBe(typical);
    expect(seriesSource(doc.model(), ground)).toBe(ground);
    expect(doc.execute(removeLevel(typical)).ok).toBe(false);
    doc.undo();
    expect(seriesOf(doc.model(), typical)).toEqual([third]);
  });

  it("refuses a chain, a level with elements, and a level repeating itself", () => {
    const doc = setup();
    doc.execute(setLevelRepeats(second, typical));
    expect(doc.execute(setLevelRepeats(third, second)).ok).toBe(false);
    expect(doc.execute(setLevelRepeats(typical, ground)).ok).toBe(false);
    expect(doc.execute(setLevelRepeats(ground, ground)).ok).toBe(false);
  });

  it("detaches a level with copies of the source's elements, undone in one step", () => {
    const doc = setup();
    doc.execute(setLevelRepeats(second, typical));
    const detach = detachLevel(doc.model(), second);
    if (detach === undefined) throw new Error("detach");
    expect(doc.execute(detach).ok).toBe(true);
    const own = [...doc.model().elements.values()].filter((e) => e.levelId === second);
    expect(own).toHaveLength(2);
    const copyWall = own.find((e) => e.kind === "wall");
    expect(own.find((e) => e.kind === "door")?.props["hostId"]).toBe(copyWall?.id);
    expect(doc.model().levels.get(second)?.repeats).toBeUndefined();
    doc.undo();
    expect(doc.model().levels.get(second)?.repeats).toBe(typical);
    expect(doc.model().elements.size).toBe(2);
    expect(detachLevel(doc.model(), ground)).toBeUndefined();
  });
});
