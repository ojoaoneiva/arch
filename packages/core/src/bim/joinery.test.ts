import { describe, expect, it } from "vitest";
import type { ElementId, LevelId, ViewId } from "../ids.ts";
import { uid } from "../testing/support.ts";
import { reflection, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { viewSchema } from "../views/view-schemas.ts";
import {
  DEFAULT_JOINERY_MODULE,
  fitModules,
  joineryDefinition,
  joinerySchema,
  joineryWidth,
  type JoineryProps,
} from "./joinery.ts";

const run: JoineryProps = {
  name: "Cozinha",
  position: vec2(0, 0),
  rotation: 0,
  mirrored: false,
  elevation: 0,
  height: 870,
  depth: 580,
  thickness: 18,
  back: 6,
  plinth: 100,
  drawerHeight: 180,
  material: "mdf-white",
  modules: [DEFAULT_JOINERY_MODULE, { ...DEFAULT_JOINERY_MODULE, width: 450, drawers: 4 }],
};

describe("joinery", () => {
  it("accepts a valid run and rejects impossible sizes", () => {
    expect(joinerySchema.safeParse(run).success).toBe(true);
    expect(joinerySchema.safeParse({ ...run, plinth: 300, height: 320 }).success).toBe(false);
    const tall = { ...run, modules: [{ ...DEFAULT_JOINERY_MODULE, drawers: 5 }] };
    expect(joinerySchema.safeParse(tall).success).toBe(false);
    expect(joinerySchema.safeParse({ ...run, modules: [] }).success).toBe(false);
    expect(joinerySchema.safeParse({ ...run, material: "Bad Id" }).success).toBe(false);
  });

  it("fits the modules to a new total width, keeping their shares", () => {
    expect(joineryWidth(run)).toBe(1050);
    const fitted = fitModules(run.modules, 1401);
    expect(joineryWidth({ modules: fitted })).toBe(1401);
    expect(fitted[0]?.width).toBe(801);
    expect(fitted[1]?.drawers).toBe(4);
    expect(fitModules([], 900)).toEqual([]);
  });

  it("moves and mirrors like a block insert", () => {
    const moved = joineryDefinition.transform?.(
      run as unknown as Readonly<Record<string, unknown>>,
      translation(vec2(100, 50)),
    ) as unknown as JoineryProps;
    expect(moved.position).toEqual(vec2(100, 50));
    const flipped = joineryDefinition.transform?.(
      run as unknown as Readonly<Record<string, unknown>>,
      reflection(vec2(0, 0), vec2(0, 1)),
    ) as unknown as JoineryProps;
    expect(flipped.mirrored).toBe(true);
  });

  it("ties a joinery detail view to its element", () => {
    const view = {
      id: uid(10) as ViewId,
      name: "Detalhe",
      kind: "joinery",
      levelId: uid(1) as LevelId,
      template: "base",
      style: "technical",
      scale: 20,
      hidden: [],
    };
    expect(viewSchema.safeParse(view).success).toBe(false);
    expect(viewSchema.safeParse({ ...view, element: uid(5) as ElementId }).success).toBe(true);
    expect(viewSchema.safeParse({ ...view, kind: "plan", element: uid(5) }).success).toBe(false);
  });
});
