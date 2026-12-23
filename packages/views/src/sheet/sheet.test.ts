import { describe, expect, it } from "vitest";
import type { Sheet, SheetId, View, ViewId } from "@grafita/core";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { PLAIN_FORMAT } from "../view/view-format.ts";
import { planView, registries, technicalHouse } from "../testing/view-testing.ts";
import { finishQuantities, legendOf } from "./legends.ts";
import { layoutSheet, nextViewportCenter } from "./layout-sheet.ts";
import { boundsOf } from "./paper.ts";
import { drawSymbol, TECHNICAL_SYMBOLS, technicalSymbol } from "../technical/symbols.ts";
import { drawDevice } from "../technical/device-plan.ts";
import { anchorOnWall } from "../technical/wall-anchor.ts";
import { LEVEL } from "../bim/house.fixture.ts";

const texts = (drawn: readonly DrawingPrimitive[]): string[] =>
  drawn.filter((p): p is TextPrimitive => p.kind === "text").map((p) => p.text);

const views = (): View[] => [
  planView({ template: "finishes", name: "Revestimentos" }),
  planView({
    id: "00000000-0000-4000-8000-00000000bbbc" as ViewId,
    template: "electrical",
    name: "Elétrica",
  }),
  planView({
    id: "00000000-0000-4000-8000-00000000bbbd" as ViewId,
    template: "lighting",
    name: "Luz",
    scale: 75,
  }),
];

const sheetOf = (list: readonly View[]): Sheet => ({
  id: "00000000-0000-4000-8000-00000000dddd" as SheetId,
  number: "E01",
  name: "Técnicas",
  size: "A1",
  viewports: list.map((v, i) => ({ view: v.id, center: { x: 150 + i * 250, y: 380 } })),
  revision: "R00",
  date: "2026-12-23",
});

describe("sheets", () => {
  it("places each view at its scale, titles it and fills the title block", () => {
    const list = views();
    const model = {
      ...technicalHouse(),
      views: new Map(list.map((v) => [v.id, v] as const)),
      project: {
        ...technicalHouse().project,
        info: {
          stage: "Executivo",
          client: "Cliente",
          address: "Rua",
          responsible: "Resp",
          registration: "CAU A0",
          designer: "Proj",
          office: "Estúdio",
        },
      },
    };
    const layout = layoutSheet(model, sheetOf(list), registries, PLAIN_FORMAT);
    expect(layout.width).toBe(841);
    expect(layout.viewports).toHaveLength(3);
    const first = layout.viewports[0];
    // The 5 m house at 1:50 is about 100 mm wide on paper.
    expect(first?.rect.w).toBeGreaterThan(95);
    expect(first?.rect.w).toBeLessThan(125);
    const words = texts(layout.primitives);
    expect(words).toEqual(
      expect.arrayContaining([
        "E01",
        "Casa",
        "Executivo",
        "Resp · CAU A0",
        "2026-12-23 · R00",
        "sheet.scaleIndicated",
        "1 : 75",
      ]),
    );
    expect(words).toContain("legend.finishes");
    expect(words).toContain("legend.electrical");
    expect(nextViewportCenter(sheetOf(list)).x).toBeGreaterThan(20);
  });

  it("gives one scale when every view shares it, and skips missing views", () => {
    const list = views().slice(0, 1);
    const model = { ...technicalHouse(), views: new Map(list.map((v) => [v.id, v] as const)) };
    const sheet = sheetOf([
      ...list,
      planView({ id: "00000000-0000-4000-8000-00000000eeee" as ViewId }),
    ]);
    const layout = layoutSheet(model, sheet, registries, PLAIN_FORMAT);
    expect(layout.viewports).toHaveLength(1);
    expect(texts(layout.primitives)).toContain("1:50");
  });

  it("measures finishes: floor and ceiling in m², walls up to the ceiling, baseboard in m", () => {
    const q = finishQuantities(technicalHouse(), planView());
    const floor = q.get("floor:01")?.value ?? 0;
    expect(floor).toBeGreaterThan(17);
    expect(floor).toBeLessThan(20);
    expect(q.get("baseboard:01")?.value ?? 0).toBeGreaterThan(16);
    expect(q.get("wall:02")?.value ?? 0).toBeCloseTo((q.get("baseboard:01")?.value ?? 0) * 2.5, 5);
    expect(legendOf(technicalHouse(), planView({ kind: "section" }), PLAIN_FORMAT)).toBeUndefined();
    expect(legendOf(technicalHouse(), planView(), PLAIN_FORMAT)).toBeUndefined();
  });
});

describe("technical symbols and devices", () => {
  it("draws every library symbol, and a question box for an unknown one", () => {
    const at = { source: "x" as never, position: { x: 0, y: 0 }, rotation: 0 };
    for (const symbol of TECHNICAL_SYMBOLS) {
      for (const tone of ["blue", "red"] as const) {
        expect(drawSymbol(symbol.id, { ...at, tone, length: 800 }).length).toBeGreaterThan(0);
      }
    }
    expect(texts(drawSymbol("nope", { ...at, tone: "blue" }))).toEqual(["?"]);
    expect(technicalSymbol("outlet-low")?.onWall).toBe(true);
  });

  it("a wall outlet starts on the wall face and points into the room", () => {
    const drawn = drawSymbol("outlet-low", {
      source: "x" as never,
      position: { x: 0, y: 75 },
      rotation: Math.PI / 2,
      tone: "blue",
    });
    const box = boundsOf(drawn);
    expect(box?.y).toBeCloseTo(75);
    expect((box?.y ?? 0) + (box?.h ?? 0)).toBeCloseTo(75 + 230);
  });

  it("anchors on the nearest wall face, never in a doorway", () => {
    const model = technicalHouse();
    const anchor = anchorOnWall(model, LEVEL, { x: 3000, y: 300 }, 600);
    expect(anchor?.position.y).toBeCloseTo(75);
    expect(anchor?.rotation).toBeCloseTo(Math.PI / 2);
    expect(anchorOnWall(model, LEVEL, { x: 2500, y: 2000 }, 600)).toBeUndefined();
    const door = anchorOnWall(model, LEVEL, { x: 1000, y: 200 }, 300);
    expect(door).toBeUndefined();
    const outside = anchorOnWall(model, LEVEL, { x: 3000, y: -300 }, 600);
    expect(outside?.rotation).toBeCloseTo(-Math.PI / 2);
  });

  it("writes the circuit next to the device, or nothing when it has none", () => {
    const model = technicalHouse();
    const strip = model.elements.get("00000000-0000-4000-8000-00000000002b" as never);
    if (strip === undefined) throw new Error("strip");
    expect(texts(drawDevice(strip))).toEqual([]);
  });
});
