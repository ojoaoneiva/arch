import {
  addDetailLine,
  addLevel,
  createDefinitionRegistry,
  createDocument,
  createModel,
  detailLineDefinition,
  mm,
  newProjectId,
  vec2,
  type ElementId,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { detailLinePlan } from "../elements/detail-line-plan.ts";
import { pickElement } from "../picking/pick.ts";
import { derivePlan } from "./derive-plan.ts";
import { createPlanRegistry } from "./plan-registry.ts";

const GROUND = "00000000-0000-4000-8000-000000000001" as LevelId;
const UPPER = "00000000-0000-4000-8000-000000000002" as LevelId;
const lineId = (n: number): ElementId =>
  `00000000-0000-4000-8000-00000000010${String(n)}` as ElementId;

const modelWithLines = () => {
  const registry = createDefinitionRegistry([detailLineDefinition]);
  if (!registry.ok) throw new Error("registry");
  const doc = createDocument(createModel({ id: newProjectId(), name: "Casa" }), {
    registry: registry.value,
  });
  doc.execute(addLevel({ id: GROUND, name: "Térreo", elevation: mm(0) }));
  doc.execute(addLevel({ id: UPPER, name: "Superior", elevation: mm(2800) }));
  doc.execute(addDetailLine(GROUND, vec2(0, 0), vec2(1000, 0), lineId(1)));
  doc.execute(addDetailLine(GROUND, vec2(0, 500), vec2(1000, 500), lineId(2)));
  doc.execute(addDetailLine(UPPER, vec2(0, 0), vec2(0, 1000), lineId(3)));
  return doc.model();
};

describe("plan derivation", () => {
  const plans = createPlanRegistry([detailLinePlan]);

  it("draws only the elements of the requested level", () => {
    const plan = derivePlan(modelWithLines(), GROUND, plans);
    expect(plan.map((p) => p.source)).toEqual([lineId(1), lineId(2)]);
    expect(plan[0]).toEqual({
      kind: "line",
      source: lineId(1),
      a: { x: 0, y: 0 },
      b: { x: 1000, y: 0 },
      style: "detail",
    });
  });

  it("skips kinds without a plan representation", () => {
    expect(derivePlan(modelWithLines(), GROUND, createPlanRegistry([]))).toEqual([]);
  });

  it("picks the nearest line within the tolerance", () => {
    const plan = derivePlan(modelWithLines(), GROUND, plans);
    expect(pickElement(plan, vec2(500, 40), 50)).toBe(lineId(1));
    expect(pickElement(plan, vec2(500, 460), 50)).toBe(lineId(2));
    expect(pickElement(plan, vec2(500, 250), 50)).toBeUndefined();
    expect(pickElement(plan, vec2(5000, 0), 50)).toBeUndefined();
    // Both lines are within a large tolerance: the closer one wins.
    expect(pickElement(plan, vec2(500, 100), 600)).toBe(lineId(1));
    expect(pickElement(plan, vec2(500, 400), 600)).toBe(lineId(2));
    expect(pickElement(plan, vec2(-5000, 500), 50)).toBeUndefined();
  });
});
