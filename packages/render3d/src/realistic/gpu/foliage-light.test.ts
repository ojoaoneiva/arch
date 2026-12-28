import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { crownNormals } from "./foliage-light.ts";

/** Two leaf vertices at the top and the side of a 2 m crown, both facing -x (inwards at +x). */
const leaves = (): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([0, 2, 0, 1, 1, 0, -1, 0, 0]), 3),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array([-1, 0, 0, -1, 0, 0, -1, 0, 0]), 3),
  );
  return geometry;
};

const normalAt = (geometry: BufferGeometry, i: number): Vector3 =>
  new Vector3().fromBufferAttribute(geometry.getAttribute("normal"), i);

describe("crown normals", () => {
  it("bends leaves towards the outside of the crown, unit length", () => {
    const geometry = leaves();
    crownNormals([geometry]);
    const top = normalAt(geometry, 0);
    expect(top.y).toBeGreaterThan(0.5);
    expect(top.length()).toBeCloseTo(1, 5);
  });

  it("turns a card that faces inwards outwards before bending it", () => {
    const geometry = leaves();
    crownNormals([geometry]);
    expect(normalAt(geometry, 1).x).toBeGreaterThan(0.9);
    expect(normalAt(geometry, 2).x).toBeLessThan(-0.8);
  });

  it("leaves an empty geometry alone", () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(0), 3));
    crownNormals([geometry]);
    expect(geometry.getAttribute("normal")).toBeUndefined();
  });
});
