import { vec2 } from "@grafita/core";
import { insidePolygon } from "@grafita/geometry";
import { describe, expect, it } from "vitest";
import { floorPattern } from "./floor-pattern.ts";
import { finishMaterial, FINISH_MATERIALS } from "./finish-materials.ts";

const room = [vec2(0, 0), vec2(3000, 0), vec2(3000, 2000), vec2(0, 2000)];
const total = (segments: ReturnType<typeof floorPattern>): number =>
  segments.reduce((sum, [a, b]) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0);

describe("floor patterns (M5B.8)", () => {
  it("draws tile joints on a fixed grid", () => {
    const joints = floorPattern(room, { kind: "tile", size: 500 });
    // 3 m × 2 m in 0.5 m tiles: 3 inner horizontal and 5 inner vertical joints, plus any that
    // fall on the walls' faces (hidden under the wall lines).
    const near = (u: number, v: number): boolean => Math.abs(u - v) < 1e-6;
    const onFace = ([a, b]: (typeof joints)[number]): boolean =>
      [0, 2000].some((y) => near(a.y, y) && near(b.y, y)) ||
      [0, 3000].some((x) => near(a.x, x) && near(b.x, x));
    const inner = joints.filter((j) => !onFace(j));
    expect(inner).toHaveLength(3 + 5);
    expect(total(inner)).toBeCloseTo(3 * 3000 + 5 * 2000);
  });

  it("lays herringbone boards inside the room, joint length about 3/w per area", () => {
    const joints = floorPattern(room, { kind: "herringbone", width: 100, length: 500 });
    for (const [a, b] of joints) {
      expect(insidePolygon(room, vec2((a.x + b.x) / 2, (a.y + b.y) / 2))).toBe(true);
    }
    // Every board has a perimeter of 2(w + l) shared by two boards: (w + l) per board of area
    // w·l, so the joints per area are (w + l) / (w·l). Each board edge is drawn by both boards.
    const expected = (6e6 * (100 + 500)) / (100 * 500);
    expect(total(joints) / 2).toBeGreaterThan(expected * 0.8);
    expect(total(joints) / 2).toBeLessThan(expected * 1.2);
  });

  it("has no joints for a plain floor, and every material id resolves", () => {
    expect(floorPattern(room, { kind: "none" })).toEqual([]);
    for (const m of FINISH_MATERIALS) expect(finishMaterial(m.id)).toBe(m);
  });
});
