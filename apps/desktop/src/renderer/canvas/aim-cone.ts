/** The cone of the selected spot (M11.6), as the lines the 3D view draws over the model. */
import type { Vec3 } from "@grafita/core";
import type { OverlayLine } from "@grafita/render3d";
import { tipOf } from "../editor/space/space-aim.ts";
import type { SpaceAim } from "../editor/space/space-types.ts";

const CONE_COLOR = 0xe0a030;
const CONE_SIDES = 8;

/**
 * Its axis, and rays on its surface to a ring at
 * the end. Two directions square to the axis give the ring; its radius is the tangent of half
 * the beam (kept under 80°, where it would run off to infinity).
 */
export const coneLines = (aim: SpaceAim): OverlayLine[] => {
  const { from, toward: d, reach } = aim;
  const upright = Math.abs(d.z) > 0.9;
  const u = upright ? { x: d.z, y: 0, z: -d.x } : { x: -d.y, y: d.x, z: 0 };
  const k = 1 / Math.hypot(u.x, u.y, u.z);
  const side = { x: u.x * k, y: u.y * k, z: u.z * k };
  const other = {
    x: d.y * side.z - d.z * side.y,
    y: d.z * side.x - d.x * side.z,
    z: d.x * side.y - d.y * side.x,
  };
  const radius = Math.min(reach, reach * Math.tan((Math.min(aim.beam, 160) * Math.PI) / 360));
  const ring = Array.from({ length: CONE_SIDES }, (_, i) => {
    const [c, s] = [Math.cos((i * Math.PI) / 4) * radius, Math.sin((i * Math.PI) / 4) * radius];
    return {
      x: from.x + d.x * reach + side.x * c + other.x * s,
      y: from.y + d.y * reach + side.y * c + other.y * s,
      z: from.z + d.z * reach + side.z * c + other.z * s,
    };
  });
  const line = (a: Vec3, b: Vec3): OverlayLine => ({ a, b, color: CONE_COLOR });
  return [
    line(from, tipOf(aim)),
    ...ring.flatMap((p, i) => [line(from, p), line(p, ring[(i + 1) % CONE_SIDES] ?? p)]),
  ];
};
