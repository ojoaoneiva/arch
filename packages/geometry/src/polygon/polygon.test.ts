import { describe, expect, it } from "vitest";
import { vec2, vec3 } from "@grafita/core";
import { area, centroid, clipBand, clipHalfPlane, pointInRing } from "./polygon.ts";
import { enclosedRegion, unionRings } from "./regions.ts";
import { box, extrude, mergeMeshes, triangulate } from "./mesh.ts";
import { sunDirection, sunPosition } from "../sun/sun.ts";

const square = [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)];

describe("polygons", () => {
  it("clips by a half-plane and a band", () => {
    expect(area(clipHalfPlane(square, vec2(0, 0), vec2(1, 0), 25))).toBeCloseTo(7500);
    expect(
      area(clipBand(square, { origin: vec2(0, 0), dir: vec2(1, 0), from: 10, to: 30 })),
    ).toBeCloseTo(2000);
    expect(clipBand(square, { origin: vec2(0, 0), dir: vec2(1, 0), from: 200, to: 300 })).toEqual(
      [],
    );
  });

  it("finds centroids, also of degenerate rings", () => {
    const c = centroid(square);
    expect([c.x, c.y]).toEqual([50, 50]);
    const line = centroid([vec2(0, 0), vec2(10, 0), vec2(20, 0)]);
    expect([line.x, line.y]).toEqual([10, 0]);
    expect(pointInRing(vec2(50, 50), square)).toBe(true);
  });

  it("finds the region enclosed by four walls around a seed", () => {
    const strip = (x0: number, y0: number, x1: number, y1: number) => [
      vec2(x0, y0),
      vec2(x1, y0),
      vec2(x1, y1),
      vec2(x0, y1),
    ];
    const walls = [
      strip(0, 0, 4000, 150),
      strip(0, 2850, 4000, 3000),
      strip(0, 0, 150, 3000),
      strip(3850, 0, 4000, 3000),
    ];
    const room = enclosedRegion(walls, vec2(2000, 1500));
    expect(area(room ?? [])).toBeCloseTo(3700 * 2700, 3);
    expect(enclosedRegion(walls, vec2(9000, 0))).toBeUndefined();
    expect(unionRings([])).toEqual([]);
  });
});

describe("meshes", () => {
  it("extrudes a prism with closed caps and sides", () => {
    const mesh = extrude(square, 0, 1000);
    expect(mesh.positions).toHaveLength(8 * 3);
    expect(mesh.indices).toHaveLength((2 * 2 + 4 * 2) * 3);
    expect(extrude(square, 10, 5).indices).toHaveLength(0);
    expect(extrude([...square].reverse(), 0, 1).indices).toHaveLength(36);
    const merged = mergeMeshes([mesh, box(vec2(0, 0), { x: 10, y: 10, z0: 0, z1: 1 }, 0.5)]);
    expect(Math.max(...merged.indices)).toBe(15);
    expect(
      triangulate(square, [[vec2(40, 40), vec2(60, 40), vec2(60, 60), vec2(40, 60)]]).length,
    ).toBe(24);
  });
});

describe("sun", () => {
  it("stands overhead at the equator at noon on an equinox", () => {
    const noon = sunPosition(0, { day: 81, hour: 12 });
    expect(noon.altitude).toBeGreaterThan((88 * Math.PI) / 180);
  });

  it("shines from the north at noon in Brasília in June and rises in the east", () => {
    const june = sunPosition(-15.79, { day: 172, hour: 12 });
    const dir = sunDirection(june, 0);
    expect(dir.y).toBeGreaterThan(0.5);
    const morning = sunDirection(sunPosition(-15.79, { day: 172, hour: 8 }), 0);
    expect(morning.x).toBeGreaterThan(0.5);
    const turned = sunDirection(june, Math.PI / 2);
    expect(turned.x).toBeLessThan(-0.5);
    expect(Math.hypot(dir.x, dir.y, dir.z)).toBeCloseTo(1, 9);
    expect(vec3(0, 0, 0).z).toBe(0);
  });
});
