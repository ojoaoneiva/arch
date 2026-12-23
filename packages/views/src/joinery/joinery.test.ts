import { joinerySchema, vec2, type Element, type JoineryProps } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { PLAIN_FORMAT } from "../view/view-format.ts";
import { deriveView } from "../view/derive-view.ts";
import { planView, registries } from "../testing/view-testing.ts";
import {
  cutList,
  joineryParts,
  joineryPlan,
  JOINERY_SOLIDS,
  PLAN_CUT_HEIGHT,
} from "./joinery-model.ts";
import { joineryPanels } from "./joinery-panels.ts";
import { joineryDetail } from "./joinery-detail.ts";
import {
  JOINERY_MATERIALS,
  JOINERY_PRESETS,
  joineryPreset,
  type JoineryShape,
} from "./joinery-presets.ts";

const props = (patch: Partial<JoineryProps> = {}): JoineryProps => ({
  name: "Armário",
  position: vec2(1000, 500),
  rotation: 0,
  mirrored: false,
  ...(joineryPreset("kitchen-base")?.shape as JoineryShape),
  ...patch,
});

const element = (p: JoineryProps): Element => ({
  id: id(70),
  kind: "joinery",
  levelId: LEVEL,
  props: p as unknown as Readonly<Record<string, unknown>>,
});

const roles = (p: JoineryProps): string[] => joineryPanels(p).map((b) => b.role);

describe("joinery panels", () => {
  it("builds carcass, dividers, drawers, shelves and doors from the modules", () => {
    const list = roles(props());
    const count = (role: string): number => list.filter((r) => r === role).length;
    expect(count("side")).toBe(2);
    expect(count("divider")).toBe(2);
    expect(count("drawer")).toBe(4);
    expect(count("door")).toBe(3);
    expect(count("shelf")).toBe(2);
    expect(count("back")).toBe(1);
    expect(count("plinth")).toBe(1);
  });

  it("leaves out back, plinth and doors when the run has none", () => {
    const bare = props({
      back: 0,
      plinth: 0,
      modules: [{ width: 600, shelves: 2, drawers: 0, doors: "none", leaves: 1 }],
    });
    expect(roles(bare)).not.toContain("back");
    expect(roles(bare)).not.toContain("plinth");
    expect(roles(bare)).not.toContain("door");
  });

  it("overlaps sliding leaves on two rails and skips doors over a full stack of drawers", () => {
    const sliding = props({
      modules: [{ width: 1200, shelves: 0, drawers: 0, doors: "sliding", leaves: 2 }],
    });
    const [a, b] = joineryPanels(sliding).filter((p) => p.role === "door");
    expect(a !== undefined && b !== undefined && a.x + a.w > b.x).toBe(true);
    expect(a?.y).not.toBe(b?.y);
    const full = props({
      height: 500,
      plinth: 0,
      drawerHeight: 250,
      modules: [{ width: 600, shelves: 0, drawers: 2, doors: "hinged", leaves: 1 }],
    });
    expect(roles(full)).not.toContain("door");
  });

  it("keeps every board inside the run", () => {
    const p = props();
    for (const b of joineryPanels(p)) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.z + b.h).toBeLessThanOrEqual(p.height + 1e-6);
      expect(b.y + b.d).toBeLessThanOrEqual(p.depth + 1e-6);
    }
  });
});

describe("joinery in plan, 3D and cut list", () => {
  it("draws base units like furniture and wall units thin", () => {
    const base = joineryPlan.draw(element(props()), { model: modelOf([]), drawPart: () => [] });
    expect(base.some((p) => p.kind === "fill" && p.tone === "object")).toBe(true);
    const wall = joineryPlan.draw(element(props({ elevation: PLAN_CUT_HEIGHT })), {
      model: modelOf([]),
      drawPart: () => [],
    });
    expect(
      wall.every((p) => (p.kind === "fill" ? p.tone === "surface" : p.style === "hatch")),
    ).toBe(true);
    const e = element(props());
    expect(joineryPlan.draw(e, { model: modelOf([]), drawPart: () => [] })).toBe(
      joineryPlan.draw(e, { model: modelOf([]), drawPart: () => [] }),
    );
  });

  it("places the boards on the plan and extrudes them at the run's elevation", () => {
    const parts = joineryParts(props({ rotation: Math.PI / 2 }));
    expect(parts.every((p) => p.ring.every((q) => q.x <= 1000 + 1e-6))).toBe(true);
    const [solid] = JOINERY_SOLIDS.solids(element(props({ elevation: 300 })), modelOf([]));
    expect(solid?.material).toBe("furniture");
    expect(Math.min(...(solid?.mesh.positions.filter((_, i) => i % 3 === 2) ?? []))).toBeCloseTo(
      300,
    );
  });

  it("groups equal boards in the cut list", () => {
    const list = cutList(props());
    const sides = list.find((i) => i.role === "side");
    expect(sides).toEqual({ role: "side", length: 770, width: 562, thickness: 18, count: 2 });
    expect(list.reduce((n, i) => n + i.count, 0)).toBe(joineryPanels(props()).length);
  });
});

describe("joinery detail and library", () => {
  it("draws elevations, plan, section, isometric, dimensions and cut list", () => {
    const e = element(props());
    const model = modelOf([e]);
    const view = planView({ kind: "joinery", element: e.id, scale: 20 });
    const drawn = deriveView(model, view, registries, PLAIN_FORMAT);
    const texts = drawn.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    for (const key of [
      "joinery.external",
      "joinery.internal",
      "joinery.plan",
      "joinery.section",
      "joinery.isometric",
      "joinery.cutList",
      "joinery.part.side",
    ])
      expect(texts).toContain(key);
    expect(texts).toContain("1850");
    expect(drawn.some((p) => p.kind === "fill" && p.tone === "cut-light")).toBe(true);
    expect(drawn.some((p) => p.kind === "text" && p.style === "note")).toBe(true);
    expect(joineryDetail(model, { ...view, element: id(99) }, PLAIN_FORMAT)).toEqual([]);
  });

  it("dimensions shelves of the first module and skips it without shelves", () => {
    const shelved = props({
      modules: [{ width: 800, shelves: 3, drawers: 0, doors: "none", leaves: 1 }],
    });
    const e = element(shelved);
    const view = planView({ kind: "joinery", element: e.id, scale: 20 });
    const count = (m: JoineryProps): number =>
      joineryDetail(modelOf([element(m)]), view, PLAIN_FORMAT).filter((p) => p.kind === "text")
        .length;
    expect(count(shelved)).toBeGreaterThan(
      count(props({ modules: [{ width: 800, shelves: 0, drawers: 0, doors: "none", leaves: 1 }] })),
    );
  });

  it("ships valid presets", () => {
    for (const preset of JOINERY_PRESETS) {
      const parsed = joinerySchema.safeParse({
        ...preset.shape,
        name: preset.id,
        position: vec2(0, 0),
        rotation: 0,
        mirrored: false,
      });
      expect(parsed.success, preset.id).toBe(true);
      expect(JOINERY_MATERIALS as readonly string[]).toContain(preset.shape.material);
    }
    expect(joineryPreset("nope")).toBeUndefined();
  });
});
