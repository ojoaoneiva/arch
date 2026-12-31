import {
  DEFAULT_LIBRARY_OBJECT,
  LIBRARY_OBJECT,
  vec2,
  type Element,
  type ElementId,
  type LevelId,
  type LibraryObjectProps,
  type Model,
} from "@grafita/core";
import { modelEntry } from "@grafita/content";
import { describe, expect, it, vi } from "vitest";
import { finishMaterial } from "../bim/finish-materials.ts";
import { luminairePlacements } from "../lighting/luminaire-placements.ts";
import { canopyRing } from "./plant-canopy.ts";
import { LIBRARY_OBJECT_SOLIDS, libraryObjectPlan, libraryShape } from "./library-object-model.ts";
import { libraryLamps, libraryPlacements } from "./library-placements.ts";

// The bundled library holds only plants (ADR-067): objects come from the test fixture.
vi.mock("@grafita/content", async (importOriginal) => {
  const { withTestObjects } = await import("@grafita/content/testing");
  return withTestObjects(await importOriginal());
});

const placed = (model: string, more: Partial<LibraryObjectProps> = {}, id = "o"): Element => ({
  id: id as ElementId,
  kind: LIBRARY_OBJECT,
  levelId: "one" as LevelId,
  props: { ...DEFAULT_LIBRARY_OBJECT, model, position: vec2(1000, 2000), ...more },
});

const modelOf = (elements: readonly Element[]): Model =>
  ({
    levels: new Map([
      ["one", { id: "one", name: "One", elevation: 3000 }],
      ["two", { id: "two", name: "Two", elevation: 6000, repeats: "one" }],
    ]),
    elements: new Map(elements.map((e) => [e.id, e])),
  }) as unknown as Model;

const draw = (element: Element) => libraryObjectPlan.draw(element, undefined as never);
const count = (element: Element, kind: string): number =>
  draw(element).filter((p) => p.kind === kind).length;
const zs = (positions: readonly number[]) => positions.filter((_, i) => i % 3 === 2);
const square = [vec2(-400, -300), vec2(400, -300), vec2(400, 300), vec2(-400, 300)];
const asset = "asset:00000000-0000-4000-8000-000000000007";

describe("library objects in plan (M8)", () => {
  it("draws a palm as a star of fronds round its trunk", () => {
    const palm = placed("coconut-palm");
    expect(count(palm, "line")).toBe(18 + 9);
    expect(count(palm, "arc")).toBe(1);
  });

  it("outlines a canopy as a lobed ring within a tenth of its radius, the same for a seed", () => {
    const at = { position: vec2(1000, 2000), rotation: 0, canopy: 4000, seed: 3 };
    const ring = canopyRing(at);
    expect(ring).toHaveLength(54);
    const radii = ring.map((p) => Math.hypot(p.x - 1000, p.y - 2000));
    expect(Math.min(...radii)).toBeGreaterThan(0.85 * 2000);
    expect(Math.max(...radii)).toBeLessThanOrEqual(2000);
    expect(canopyRing(at)).toEqual(ring);
  });

  it("draws other models by their footprint, thin when they hang above the cut", () => {
    const sofa = draw(placed("sofa-modern"));
    expect(sofa.some((p) => p.kind === "fill")).toBe(true);
    const lamp = draw(placed("wall-lamp", { elevation: 2000 }));
    const lines = lamp.filter((p) => p.kind === "line");
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((p) => p.style === "hatch")).toBe(true);
  });

  it("scales a footprint and keeps an imported model's own", () => {
    const shape = libraryShape(placed(asset, { outline: square, height: 900 }).props as never);
    expect(shape).toEqual({ outline: square, height: 900, category: undefined });
    expect(libraryShape(placed(asset).props as never)).toBeUndefined();
    expect(libraryShape(placed("no-such-model").props as never)).toBeUndefined();
    expect(draw(placed(asset))).toEqual([]);
    const lines = (scale: number) =>
      draw(placed(asset, { outline: square, height: 900, scale }))
        .filter((p) => p.kind === "line")
        .map((p) => p.a.x);
    expect(Math.max(...lines(2)) - 1000).toBeCloseTo(2 * (Math.max(...lines(1)) - 1000));
  });

  it("takes the last variant when asked for one past it", () => {
    const entry = modelEntry("coconut-palm");
    const last = entry?.variants.at(-1)?.size[2];
    expect(libraryShape(placed("coconut-palm", { variant: 15 }).props as never)?.height).toBe(last);
  });
});

describe("library objects in 3D (M8)", () => {
  it("stands a stand-in volume up to the model's height, from its elevation", () => {
    const [solid, ...rest] = LIBRARY_OBJECT_SOLIDS.solids(
      placed("sofa-modern", { elevation: 100, scale: 2 }),
      undefined as never,
    );
    const height = modelEntry("sofa-modern")?.variants[0]?.size[2] ?? 0;
    expect(rest).toHaveLength(0);
    expect(solid?.proxy).toBe(true);
    expect(solid?.material).toBe("furniture");
    expect(Math.min(...zs(solid?.mesh.positions ?? []))).toBeCloseTo(100);
    expect(Math.max(...zs(solid?.mesh.positions ?? []))).toBeCloseTo(100 + 2 * height);
  });

  it("colours a plant's volume as leaves and draws nothing for an unknown model", () => {
    const [plant] = LIBRARY_OBJECT_SOLIDS.solids(placed("coconut-palm"), undefined as never);
    expect(plant?.material).toBe("vegetation");
    expect(plant?.color).toBeDefined();
    expect(LIBRARY_OBJECT_SOLIDS.solids(placed("nope"), undefined as never)).toEqual([]);
  });
});

describe("where the realistic views draw library models (M8)", () => {
  it("places each object on every level that draws it, at its level's height", () => {
    const model = modelOf([placed("sofa-modern", { elevation: 500, seed: 9, mirrored: true })]);
    const all = libraryPlacements(model);
    expect(all.map((p) => p.base.z)).toEqual([3500, 6500]);
    expect(all[0]).toMatchObject({ model: "sofa-modern", seed: 9, mirrored: true, scale: 1 });
    expect(libraryPlacements(model, { levels: new Set(["two" as LevelId]) })).toHaveLength(1);
    expect(libraryPlacements(model, { phases: new Set(["existing"]) })).toHaveLength(0);
  });

  it("lights the library's lamps at their emitter, scaled, among the luminaires", () => {
    const model = modelOf([placed("street-lamp", { scale: 0.5 }), placed("sofa-modern", {}, "s")]);
    const emitter = modelEntry("street-lamp")?.emitter?.height ?? 0;
    expect(emitter).toBeGreaterThan(0);
    const lamps = libraryLamps(model, { levels: new Set(["one" as LevelId]) });
    expect(lamps.map((l) => l.at)).toEqual([{ x: 1000, y: 2000, z: 3000 + emitter * 0.5 }]);
    expect(luminairePlacements(model).filter((p) => p.at.x === 1000)).toHaveLength(2);
  });
});

describe("library materials as finishes (M8)", () => {
  it("finds a library material by its id, laid on floors or walls by its category", () => {
    expect(finishMaterial("marble-carrara")).toMatchObject({ group: "floor" });
    expect(finishMaterial("marble-carrara")?.texture).toBe("marble-carrara");
    expect(finishMaterial("paint-smooth-white")?.group).toBe("wall");
    expect(finishMaterial("tile-48")?.texture).toBeUndefined();
    expect(finishMaterial("no-such-material")).toBeUndefined();
  });
});
