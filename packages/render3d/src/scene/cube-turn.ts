/**
 * How the view cube turns with the camera (M5B.19): the rotation that takes the model's axes
 * (east, north, up) to the screen, as a CSS `matrix3d`, so the cube and its compass show the
 * model from the same side as the 3D view.
 *
 * Geometry notes:
 * - The camera looks from `position` at `target` with Z up. Its own axes are: z towards the
 *   viewer (position − target), x to the right (up × z), y up (z × x). The rows of the rotation
 *   from the model to the camera are those three axes.
 * - The project's north turns the model by `north` radians about Z, as the standard views do.
 * - CSS has y pointing down. Its numbers are the camera's with y negated, F = diag(1, −1, 1);
 *   the cube's own frame is likewise the model's with y negated (x east, y south, z up), so
 *   the matrix that turns the cube is F·R·F, which is still a rotation (nothing is mirrored).
 */
import type { Vec3 } from "@grafita/core";

const normalize = (x: number, y: number, z: number): readonly [number, number, number] => {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
};

/** Rows of the rotation from the model (north turned by `north`) to the camera. */
export const viewRotation = (position: Vec3, target: Vec3, north: number): readonly number[][] => {
  const [zx, zy, zz] = normalize(
    position.x - target.x,
    position.y - target.y,
    position.z - target.z,
  );
  // Straight down (or up) the right-hand axis is east, turned by the north.
  const across = Math.hypot(zx, zy) < 1e-9;
  const [xx, xy] = across ? [Math.cos(north), Math.sin(north)] : normalize(-zy, zx, 0);
  const xz = 0;
  const yc = [zy * xz - zz * xy, zz * xx - zx * xz, zx * xy - zy * xx];
  const rows = [[xx, xy, xz], yc, [zx, zy, zz]];
  const c = Math.cos(north);
  const s = Math.sin(north);
  // R · Rz(north): the model's north axis is (−sin, cos) in the scene.
  return rows.map(([a = 0, b = 0, d = 0]) => [a * c + b * s, -a * s + b * c, d]);
};

const FLIP = [1, -1, 1] as const;

/** The CSS `matrix3d` values (column-major) that turn the view cube as the camera sees it. */
export const cubeMatrix = (position: Vec3, target: Vec3, north: number): readonly number[] => {
  const r = viewRotation(position, target, north);
  const at = (i: number, j: number): number => (FLIP[i] ?? 1) * (r[i]?.[j] ?? 0) * (FLIP[j] ?? 1);
  return [
    at(0, 0),
    at(1, 0),
    at(2, 0),
    0,
    at(0, 1),
    at(1, 1),
    at(2, 1),
    0,
    at(0, 2),
    at(1, 2),
    at(2, 2),
    0,
    0,
    0,
    0,
    1,
  ];
};

/** Called after every frame with the view cube's CSS matrix. */
export type TurnListener = (matrix: readonly number[]) => void;
