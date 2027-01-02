import { Group, Mesh, PerspectiveCamera, Vector3, type MeshBasicMaterial } from "three";
import { describe, expect, it } from "vitest";
import { CUT_DIRECTIONS, cutPlaneOf } from "./cut-plane.ts";
import { CUT_HANDLE_PIXELS, cutWidget, cutWidgetObjects, faceHandle } from "./cut-widget.ts";

const house = { min: { x: 0, y: 0, z: 0 }, max: { x: 12_000, y: 8_000, z: 6_000 } };
const AXIS = { longitudinal: "y", transversal: "x", horizontal: "z" } as const;

describe("the cut plane as it is seen and dragged (M11.1)", () => {
  it("stands on the cut, passes the model on every side and has its handle on the edge", () => {
    for (const direction of CUT_DIRECTIONS) {
      const cut = { direction, position: 2500 };
      const { corners, handle, normal } = cutWidget(cut, house, false);
      const own = AXIS[direction];
      for (const p of [...corners, handle]) expect(p[own]).toBe(2500);
      for (const axis of (["x", "y", "z"] as const).filter((a) => a !== own)) {
        const along = corners.map((p) => p[axis]);
        expect(Math.min(...along)).toBeLessThan(house.min[axis]);
        expect(Math.max(...along)).toBeGreaterThan(house.max[axis]);
      }
      const edges = corners.map((a, i) => [a, corners[(i + 1) % 4] ?? a] as const);
      const onEdge = edges.some(([a, b]) =>
        (["x", "y", "z"] as const).every((k) => Math.abs((a[k] + b[k]) / 2 - handle[k]) < 1e-6),
      );
      expect(onEdge).toBe(true);
      expect(normal).toEqual(cutPlaneOf(cut).normal);
    }
  });

  it("keeps a margin around a very small model", () => {
    const dot = { min: { x: 0, y: 0, z: 0 }, max: { x: 10, y: 10, z: 10 } };
    const { corners } = cutWidget({ direction: "horizontal", position: 5 }, dot, false);
    expect(corners[0]).toEqual({ x: -500, y: -500, z: 5 });
  });

  it("is a fill, an outline and a grip; the fill is stronger while selected", () => {
    const opacity = (selected: boolean): number => {
      const widget = cutWidget({ direction: "transversal", position: 0 }, house, selected);
      const [fill, outline, grip] = cutWidgetObjects(widget);
      expect(outline?.geometry.getAttribute("position").count).toBe(8);
      expect(grip?.userData).toMatchObject({
        grip: true,
        pixels: CUT_HANDLE_PIXELS,
        along: widget.normal,
      });
      return (fill?.material as MeshBasicMaterial).opacity;
    };
    expect(opacity(true)).toBeGreaterThan(opacity(false));
  });

  it("turns the grip to the viewer, its arrows along the plane's way", () => {
    const camera = new PerspectiveCamera();
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    // The model's Z points up in a scene whose Y does.
    const scene = new Group();
    scene.rotation.x = -Math.PI / 2;
    const grip = new Mesh();
    scene.add(grip);
    const arrow = (along: { x: number; y: number; z: number }): Vector3 => {
      grip.userData["along"] = along;
      faceHandle(grip, camera);
      scene.updateMatrixWorld(true);
      return new Vector3(1, 0, 0).transformDirection(grip.matrixWorld);
    };
    expect(arrow({ x: 0, y: 0, z: 1 }).y).toBeCloseTo(1, 6);
    expect(arrow({ x: 1, y: 0, z: 0 }).x).toBeCloseTo(1, 6);
    // Moving straight away from the viewer has no direction on screen: the grip stays level.
    expect(arrow({ x: 0, y: 1, z: 0 }).x).toBeCloseTo(1, 6);
    expect(new Vector3(0, 0, 1).transformDirection(grip.matrixWorld).z).toBeCloseTo(1, 6);
  });

  it("leaves alone what is not a grip in a scene", () => {
    const camera = new PerspectiveCamera();
    const loose = new Mesh();
    loose.userData["along"] = { x: 1, y: 0, z: 0 };
    const plain = new Mesh();
    new Group().add(plain);
    camera.rotation.y = 1;
    for (const object of [loose, plain]) {
      faceHandle(object, camera);
      expect(object.quaternion.toArray()).toEqual([0, 0, 0, 1]);
    }
  });
});
