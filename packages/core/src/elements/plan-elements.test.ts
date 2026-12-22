import { describe, expect, it } from "vitest";
import { reflection, rotation, scaling } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { arcEndpoints, arcThroughPoints, type ArcProps } from "./circle-arc.ts";
import { arcDefinition, circleDefinition } from "./circle-arc.ts";
import { polylineDefinition, polylineSegments, polylineSchema } from "./polyline.ts";
import { PLAN_ELEMENT_DEFINITIONS } from "./plan-elements.ts";

const square = [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)];

describe("polyline", () => {
  it("validates point count, repeats and closing", () => {
    expect(polylineSchema.safeParse({ points: square, closed: true }).success).toBe(true);
    expect(polylineSchema.safeParse({ points: [vec2(0, 0)], closed: false }).success).toBe(false);
    expect(polylineSchema.safeParse({ points: square.slice(0, 2), closed: true }).success).toBe(
      false,
    );
    const repeated = [vec2(0, 0), vec2(0, 0), vec2(5, 5)];
    expect(polylineSchema.safeParse({ points: repeated, closed: false }).success).toBe(false);
  });

  it("lists its segments, with the closing one when closed", () => {
    expect(polylineSegments({ points: square, closed: false })).toHaveLength(3);
    expect(polylineSegments({ points: square, closed: true }).at(-1)).toEqual([
      vec2(0, 100),
      vec2(0, 0),
    ]);
  });

  it("transforms every point", () => {
    const turned = polylineDefinition.transform?.(
      { points: square, closed: true },
      rotation(vec2(0, 0), Math.PI / 2),
    ) as { points: { x: number; y: number }[] };
    expect(turned.points[1]?.x).toBeCloseTo(0);
    expect(turned.points[1]?.y).toBeCloseTo(100);
  });
});

describe("circle and arc", () => {
  it("scales the radius of a circle", () => {
    const grown = circleDefinition.transform?.(
      { center: vec2(10, 0), radius: 50 },
      scaling(vec2(0, 0), 2),
    );
    expect(grown).toEqual({ center: vec2(20, 0), radius: 100 });
  });

  it("finds the arc through three points, in either turning direction", () => {
    const ccw = arcThroughPoints(vec2(100, 0), vec2(0, 100), vec2(-100, 0));
    expect(ccw?.center.x).toBeCloseTo(0);
    expect(ccw?.center.y).toBeCloseTo(0);
    expect(ccw?.radius).toBeCloseTo(100);
    expect(ccw?.sweep).toBeCloseTo(Math.PI);
    const cw = arcThroughPoints(vec2(-100, 0), vec2(0, 100), vec2(100, 0));
    expect(cw?.startAngle).toBeCloseTo(0);
    expect(arcThroughPoints(vec2(0, 0), vec2(1, 1), vec2(2, 2))).toBeUndefined();
  });

  it("keeps the same end points after a mirror, with the direction flipped", () => {
    const arc: ArcProps = { center: vec2(0, 0), radius: 100, startAngle: 0, sweep: Math.PI / 2 };
    const mirrored = arcDefinition.transform?.(
      { ...arc },
      reflection(vec2(0, 0), vec2(0, 1)),
    ) as unknown as ArcProps;
    const [start, end] = arcEndpoints(mirrored);
    expect(start.x).toBeCloseTo(0);
    expect(start.y).toBeCloseTo(100);
    expect(end.x).toBeCloseTo(-100);
    expect(end.y).toBeCloseTo(0);
    expect(mirrored.sweep).toBeCloseTo(Math.PI / 2);
  });
});

describe("annotations", () => {
  it("validates text, dimensions and hatches and keeps mirrored text readable", async () => {
    const { createDefinitionRegistry } = await import("../registry/registry.ts");
    const { DIMENSION, HATCH, TEXT, textDefinition } = await import("./annotation-elements.ts");
    const created = createDefinitionRegistry(PLAN_ELEMENT_DEFINITIONS);
    if (!created.ok) throw new Error("registry");
    const r = created.value;
    const text = { position: vec2(0, 0), text: "Sala", height: 125, rotation: 0 };
    expect(r.validate(TEXT, text).ok).toBe(true);
    expect(r.validate(TEXT, { ...text, text: "a\u0007" }).ok).toBe(false);
    expect(r.validate(DIMENSION, { points: [vec2(0, 0)], offset: 0, textHeight: 1 }).ok).toBe(
      false,
    );
    const hatch = {
      boundary: [vec2(0, 0), vec2(1, 0), vec2(0, 1)],
      pattern: "lines",
      angle: 0,
      spacing: 50,
    };
    expect(r.validate(HATCH, hatch).ok).toBe(true);
    expect(r.validate(HATCH, { ...hatch, pattern: "<b>" }).ok).toBe(false);
    const mirrored = textDefinition.transform?.({ ...text }, reflection(vec2(0, 0), vec2(0, 1)));
    expect(Math.abs(Math.cos(mirrored?.["rotation"] as number))).toBeCloseTo(1);
    expect(
      r.transform(
        DIMENSION,
        { points: [vec2(0, 0), vec2(1, 0)], offset: 5, textHeight: 1 },
        reflection(vec2(0, 0), vec2(1, 0)),
      ).ok,
    ).toBe(true);
  });
});
