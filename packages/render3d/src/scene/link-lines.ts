/** Straight lines standing in the scene (between exploded levels, M10.28), hidden by the model. */
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  type Group,
} from "three";
import type { Vec3 } from "@grafita/core";

export type Segment3 = readonly [Vec3, Vec3];

const DEFAULT_COLOR = 0x8a8a8a;

/** Replaces the group's lines by these. */
export const fillLinks = (
  group: Group,
  segments: readonly Segment3[],
  color = DEFAULT_COLOR,
): void => {
  for (const child of [...group.children]) {
    if (child instanceof LineSegments) {
      const line = child as LineSegments<BufferGeometry, LineBasicMaterial>;
      line.geometry.dispose();
      line.material.dispose();
    }
    group.remove(child);
  }
  if (segments.length === 0) return;
  const geometry = new BufferGeometry();
  const points = segments.flatMap(([a, b]) => [a.x, a.y, a.z, b.x, b.y, b.z]);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  group.add(new LineSegments(geometry, new LineBasicMaterial({ color })));
};
