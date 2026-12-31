import { Group, Mesh, type BufferGeometry, type LineBasicMaterial, type LineSegments } from "three";
import { describe, expect, it } from "vitest";
import { fillLinks, type Segment3 } from "./link-lines.ts";

const link: Segment3 = [
  { x: 0, y: 0, z: 3000 },
  { x: 0, y: 0, z: 9000 },
];
const drawn = (group: Group) =>
  group.children[0] as LineSegments<BufferGeometry, LineBasicMaterial>;

describe("the lines between exploded levels in the scene (M10.28)", () => {
  it("draws every link in one object, grey unless the style has its own colour", () => {
    const group = new Group();
    fillLinks(group, [link, link]);
    expect(group.children).toHaveLength(1);
    expect(drawn(group).geometry.getAttribute("position").count).toBe(4);
    const grey = drawn(group).material.color.getHex();
    fillLinks(group, [link], 0x173289);
    expect(group.children).toHaveLength(1);
    expect(drawn(group).material.color.getHex()).toBe(0x173289);
    expect(grey).not.toBe(0x173289);
  });

  it("leaves nothing behind when the levels come together", () => {
    const group = new Group();
    group.add(new Mesh());
    fillLinks(group, [link]);
    fillLinks(group, []);
    expect(group.children).toHaveLength(0);
  });
});
