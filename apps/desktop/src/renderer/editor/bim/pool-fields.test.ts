import { describe, expect, it } from "vitest";
import {
  createModel,
  POOL_DEFAULTS,
  poolSchema,
  vec2,
  type Element,
  type ElementId,
  type LevelId,
  type ProjectId,
} from "@grafita/core";
import { poolFields } from "./pool-fields.ts";

const model = createModel({ id: "project" as ProjectId, name: "pool" });
const pool = (props: object = {}): Element => ({
  id: "pool" as ElementId,
  kind: "pool",
  levelId: "level" as LevelId,
  props: {
    ...POOL_DEFAULTS,
    boundary: [vec2(0, 0), vec2(8000, 0), vec2(8000, 4000), vec2(0, 4000)],
    ...props,
  },
});
const edit = (e: Element, key: string, value: string) =>
  poolFields(model, e)
    .find((f) => f.key === key)
    ?.update?.(value);

describe("pool fields", () => {
  it("edits the water in the units shown, within what it allows", () => {
    expect(edit(pool(), "water.turbulence", "45")).toMatchObject({ water: { turbulence: 0.45 } });
    expect(edit(pool(), "water.clarity", "2,5")).toMatchObject({ water: { clarity: 2500 } });
    expect(edit(pool(), "water.turbulence", "900")).toMatchObject({ water: { turbulence: 1 } });
    expect(edit(pool(), "water.turbulence", "x")).toBeUndefined();
  });

  it("starts from a preset's own numbers", () => {
    const choppy = pool({ water: { turbulence: 1 } });
    expect(edit(choppy, "water.preset", "mirror")?.["water"]).toEqual({ preset: "mirror" });
  });

  it("gives props the model accepts", () => {
    for (const field of poolFields(model, pool()))
      if (field.update !== undefined)
        expect(poolSchema.safeParse(field.update(String(field.value))).success).toBe(true);
  });
});
