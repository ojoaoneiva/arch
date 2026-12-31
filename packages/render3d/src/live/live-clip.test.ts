import { Ray, Vector3 } from "three";
import { box } from "@grafita/geometry";
import type { ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { cutPlaneOf } from "../scene/cut-plane.ts";
import { keptSpan, liveClip, scenePlane } from "./gpu/live-clip.ts";

const plane = scenePlane(cutPlaneOf({ direction: "longitudinal", position: 2000 }));

describe("the cut plane in the realistic view (M11.1)", () => {
  it("keeps north in the scene's axes, where north is -z", () => {
    expect(plane.distanceToPoint(new Vector3(0, 0, -3))).toBeCloseTo(1);
    expect(plane.distanceToPoint(new Vector3(0, 0, 0))).toBeCloseTo(-2);
  });

  it("sees only the part of a ray on the kept side", () => {
    const north = new Vector3(0, 0, -1);
    expect(keptSpan(plane, new Ray(new Vector3(0, 0, 0), north))).toEqual([2, Infinity]);
    expect(keptSpan(plane, new Ray(new Vector3(0, 0, -5), north))).toEqual([0, Infinity]);
    const south = new Vector3(0, 0, 1);
    expect(keptSpan(plane, new Ray(new Vector3(0, 0, -5), south))?.[1]).toBeCloseTo(3);
    expect(keptSpan(plane, new Ray(new Vector3(0, 0, 0), south))).toBeUndefined();
    const up = new Vector3(0, 1, 0);
    expect(keptSpan(plane, new Ray(new Vector3(0, 0, 0), up))).toBeUndefined();
  });

  it("moves without a new plane, and shows the cut faces only while cutting", () => {
    const clip = liveClip();
    const solid = {
      source: "w" as ElementId,
      mesh: box({ x: 0, y: 0 }, { x: 1000, y: 1000, z0: 0, z1: 1000 }),
      material: "wall",
    } as const;
    clip.show(cutPlaneOf({ direction: "longitudinal", position: 0 }), [solid]);
    const [first] = clip.group.clippingPlanes;
    expect(clip.faces.visible).toBe(true);
    clip.show(cutPlaneOf({ direction: "longitudinal", position: 5000 }), [solid]);
    expect(clip.group.clippingPlanes[0]).toBe(first);
    expect(clip.faces.visible).toBe(false);
    clip.show(undefined, [solid]);
    expect(clip.group.enabled).toBe(false);
    clip.dispose();
  });
});
