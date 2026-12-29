import {
  Group,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Plane,
  Vector3,
  type MeshBasicMaterial,
} from "three";
import { vec3, type ElementId, type LevelId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { hitAt, rayAt } from "../webgl/pick.ts";
import { pixelAt } from "./hit.ts";
import { clearOverlay, fillOverlay, fitGrips } from "./overlay-objects.ts";
import { buildSceneObjects } from "./scene-objects.ts";

const LEVEL = "l3" as LevelId;
const wall = (source: string, y: number, more: Partial<Solid> = {}): Solid => ({
  source: source as ElementId,
  mesh: box({ x: -500, y }, { x: 1000, y: 100, z0: 0, z1: 1000 }),
  material: "wall",
  level: LEVEL,
  ...more,
});

/** Looking along +y from 5 m away, 500 mm above the floor. */
const viewOf = (solids: readonly Solid[]) => {
  const camera = new PerspectiveCamera(40, 1, 10, 100_000);
  camera.up.set(0, 0, 1);
  camera.position.set(0, -5000, 500);
  camera.lookAt(0, 0, 500);
  camera.updateMatrixWorld(true);
  const objects = buildSceneObjects(solids, "grey");
  objects.updateMatrixWorld(true);
  return { camera, objects, width: 200, height: 200 };
};

describe("what the pointer meets in 3D (M10.6)", () => {
  it("gives the element, its level, the point and the side facing the viewer", () => {
    const hit = hitAt(viewOf([wall("near", 0), wall("far", 1000)]), 100, 100);
    expect(hit).toMatchObject({ source: "near", level: LEVEL });
    // The box is centred on y: its near face stands 50 mm before.
    expect(hit?.point.y).toBeCloseTo(-50);
    expect(hit?.normal.y).toBeCloseTo(-1);
    expect(hitAt(viewOf([wall("near", 0)]), 1, 1)).toBeUndefined();
  });

  it("passes through what is faint and what the cut hides", () => {
    const faint = viewOf([wall("near", 0, { faded: true }), wall("far", 1000)]);
    expect(hitAt(faint, 100, 100)?.source).toBe("far");
    const plane = new Plane(new Vector3(0, 1, 0), -500);
    expect(hitAt(viewOf([wall("near", 0), wall("far", 1000)]), 100, 100, plane)?.source).toBe(
      "far",
    );
  });

  it("knows how many millimetres a pixel covers at a point", () => {
    const frame = viewOf([]);
    const point = { x: 0, y: 0, z: 500 };
    const next = rayAt(frame, 101, 100);
    const t = 5000 / next.direction.y;
    expect(pixelAt(rayAt(frame, 100, 100), point)).toBeCloseTo(next.direction.x * t, 0);
  });
});

describe("what is drawn over the model while editing (M10.6)", () => {
  it("draws the outline, the preview, guides and grips, and clears them", () => {
    const group = new Group();
    fillOverlay(group, {
      hover: [wall("a", 0)],
      ghost: [wall("b", 0), wall("c", 0, { color: [1, 0, 0] })],
      lines: [{ a: vec3(0, 0, 0), b: vec3(1, 0, 0), color: 0xff0000 }],
      grips: [vec3(0, 0, 0)],
    });
    // Hover, the uncoloured ghost's outline and the guide; two ghosts and one grip.
    expect(group.children.filter((o) => o instanceof LineSegments)).toHaveLength(3);
    const meshes = group.children.filter((o) => o instanceof Mesh);
    expect(meshes).toHaveLength(3);
    const opacities = meshes.map((m) => (m.material as MeshBasicMaterial).opacity);
    expect(opacities[1]).toBeGreaterThan(opacities[0] ?? 1);
    const { camera } = viewOf([]);
    fitGrips(group, camera, 200);
    const grip = group.children.find((o) => o.userData["grip"] === true);
    // 10 px at 5 m with a 40° view 200 px tall.
    expect(grip?.scale.x).toBeCloseTo((10 * 2 * 5025 * Math.tan(Math.PI / 9)) / 200, 0);
    fillOverlay(group, {});
    expect(group.children).toHaveLength(0);
    clearOverlay(group);
    expect(group.children).toHaveLength(0);
  });
});
