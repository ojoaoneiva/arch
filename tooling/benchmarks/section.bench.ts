// A perspective section against the orthogonal one (M10.23, docs/14 section 17.5): the
// transformation of the points must not cost more than drawing the section did.
import {
  createModel,
  newElementId,
  newProjectId,
  STANDARD_TYPES,
  vec2,
  WALL_TYPE_MASONRY_15,
  type Element,
  type Level,
  type LevelId,
  type Model,
  type Vec2,
  type View,
  type ViewId,
} from "@grafita/core";
import { BIM_SOLIDS, createSolidRegistry, sectionDrawing } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { medianMs } from "./measure.ts";

const FLOORS = 8;
const SIDE = 4000;
const BAYS = 4;

const levelId = (n: number): LevelId =>
  `00000000-0000-4000-8000-0000000000${(16 + n).toString(16)}` as LevelId;

const wall = (level: LevelId, start: Vec2, end: Vec2): Element => ({
  id: newElementId(),
  kind: "wall",
  levelId: level,
  props: {
    start,
    end,
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  },
});

/** Eight storeys of sixteen rooms each. */
const building = (): Model => {
  const levels = Array.from({ length: FLOORS }, (_, n): Level => ({
    id: levelId(n),
    name: String(n),
    elevation: (n * 2950) as Level["elevation"],
  }));
  const end = SIDE * BAYS;
  const elements = levels.flatMap(({ id }) => {
    const walls = Array.from({ length: BAYS + 1 }, (_, i) => [
      wall(id, vec2(i * SIDE, 0), vec2(i * SIDE, end)),
      wall(id, vec2(0, i * SIDE), vec2(end, i * SIDE)),
    ]).flat();
    const boundary = [vec2(0, 0), vec2(end, 0), vec2(end, end), vec2(0, end)];
    const slab: Element = {
      id: newElementId(),
      kind: "slab",
      levelId: id,
      props: { boundary, thickness: 150, offset: 0 },
    };
    return [...walls, slab];
  });
  return {
    ...createModel({ id: newProjectId(), name: "Bench" }, STANDARD_TYPES),
    levels: new Map(levels.map((l) => [l.id, l])),
    elements: new Map(elements.map((e) => [e.id, e])),
  };
};

describe("section budgets", () => {
  it("draws a perspective section in at most twice the time of the orthogonal one", () => {
    const model = building();
    const solids = createSolidRegistry(BIM_SOLIDS);
    const view: View = {
      id: "00000000-0000-4000-8000-00000000bbbb" as ViewId,
      name: "Corte",
      kind: "section",
      levelId: levelId(0),
      template: "general",
      style: "presentation",
      scale: 50,
      hidden: [],
      // Both see the whole building behind the plane.
      depth: SIDE * BAYS * 2,
      line: { a: vec2(-500, 2000), b: vec2(SIDE * BAYS + 500, 2000) },
    };
    // Drawings are kept by view: a copy each time draws it again.
    const time = (patch: Partial<View>): number =>
      medianMs(() => {
        const { primitives } = sectionDrawing(model, { ...view, ...patch }, solids);
        expect(primitives.length).toBeGreaterThan(FLOORS);
      }, 7);
    const straight = time({});
    const perspective = time({ perspective: {} });
    console.info(
      `\nsection (median ms)\n  orthogonal ${straight.toFixed(1)}, perspective ${perspective.toFixed(1)}`,
    );
    expect(perspective).toBeLessThan(2 * straight + 5);
  });
});
