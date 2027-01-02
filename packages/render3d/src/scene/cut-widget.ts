/**
 * The cut plane as it is seen and dragged (M11.1, ADR-079): a rectangle a little larger than
 * the model, outlined in blue with a faint fill, and a round handle on its edge with an arrow to
 * each side the plane moves to. Where it stands comes from the cut and the model's extent.
 */
import type { Vec3 } from "@grafita/core";
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Camera,
  type Object3D,
} from "three";
import type { Bounds } from "./camera-math.ts";
import { cutPlaneOf, type Cut3d } from "./cut-plane.ts";

export interface CutWidget {
  readonly corners: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly handle: Vec3;
  /** Unit direction the plane is dragged along. */
  readonly normal: Vec3;
  readonly selected: boolean;
}

const BLUE = 0x2f7fd8;
/** How far the rectangle passes the model: this share of its diagonal, and at least this much. */
const MARGIN = 0.05;
const MARGIN_MIN = 500;
/** Diameter of the handle on screen, in CSS pixels. */
export const CUT_HANDLE_PIXELS = 26;

export const cutWidget = (cut: Cut3d, { min, max }: Bounds, selected: boolean): CutWidget => {
  const diagonal = Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z);
  const m = Math.max(MARGIN_MIN, diagonal * MARGIN);
  const [lo, hi] = [
    { x: min.x - m, y: min.y - m, z: min.z - m / 2 },
    { x: max.x + m, y: max.y + m, z: max.z + m / 2 },
  ];
  const { position: at, direction } = cut;
  const { normal } = cutPlaneOf(cut);
  const base = { normal, selected };
  if (direction === "horizontal")
    return {
      ...base,
      corners: [
        { x: lo.x, y: lo.y, z: at },
        { x: hi.x, y: lo.y, z: at },
        { x: hi.x, y: hi.y, z: at },
        { x: lo.x, y: hi.y, z: at },
      ],
      handle: { x: (lo.x + hi.x) / 2, y: lo.y, z: at },
    };
  const point = (s: "lo" | "hi", z: number): Vec3 => {
    const end = s === "lo" ? lo : hi;
    return direction === "longitudinal" ? { x: end.x, y: at, z } : { x: at, y: end.y, z };
  };
  const [a, b] = [point("lo", hi.z), point("hi", hi.z)];
  return {
    ...base,
    corners: [point("lo", lo.z), point("hi", lo.z), b, a],
    handle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: hi.z },
  };
};

const flat = (points: readonly Vec3[]): Float32Array =>
  new Float32Array(points.flatMap((p) => [p.x, p.y, p.z]));

const fillOf = ({ corners, selected }: CutWidget): Mesh => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(flat(corners), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const opacity = selected ? 0.16 : 0.08;
  const material = new MeshBasicMaterial({ color: BLUE, transparent: true, opacity });
  Object.assign(material, { side: DoubleSide, depthWrite: false });
  return new Mesh(geometry, material);
};

const outlineOf = ({ corners: [a, b, c, d] }: CutWidget): LineSegments => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(flat([a, b, b, c, c, d, d, a]), 3));
  return new LineSegments(geometry, new LineBasicMaterial({ color: BLUE }));
};

/** A white disc with a blue rim and two arrow heads, one unit across, in one mesh. */
const discGeometry = (): BufferGeometry => {
  const parts: readonly (readonly [BufferGeometry, number, number])[] = [
    [new CircleGeometry(0.5, 32), BLUE, 0],
    [new CircleGeometry(0.44, 32), 0xffffff, 0.001],
  ];
  const [positions, colors]: [number[], number[]] = [[], []];
  const push = (x: number, y: number, z: number, hex: number): void => {
    positions.push(x, y, z);
    colors.push(...new Color(hex).toArray());
  };
  for (const [part, color, z] of parts) {
    const p = part.getAttribute("position");
    for (const i of part.getIndex()?.array ?? []) push(p.getX(i), p.getY(i), z, color);
    part.dispose();
  }
  const arrow: readonly (readonly [number, number])[] = [
    [0.08, -0.16],
    [0.3, 0],
    [0.08, 0.16],
  ];
  for (const side of [1, -1]) for (const [x, y] of arrow) push(x * side, y * side, 0.002, BLUE);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  return geometry;
};

const handleOf = ({ handle, normal }: CutWidget): Mesh => {
  const material = new MeshBasicMaterial({ vertexColors: true, depthTest: false });
  const mesh = new Mesh(discGeometry(), material);
  mesh.position.set(handle.x, handle.y, handle.z);
  Object.assign(mesh.userData, { grip: true, pixels: CUT_HANDLE_PIXELS, along: normal });
  return mesh;
};

export const cutWidgetObjects = (widget: CutWidget): readonly (Mesh | LineSegments)[] => [
  fillOf(widget),
  outlineOf(widget),
  handleOf(widget),
];

/** Turns the handle to the viewer, its arrows along the way the plane moves on screen. */
export const faceHandle = (handle: Object3D, camera: Camera): void => {
  const along = handle.userData["along"] as Vec3 | undefined;
  const { parent } = handle;
  if (along === undefined || parent === null) return;
  const turn = parent.getWorldQuaternion(new Quaternion());
  const eye = camera.getWorldQuaternion(new Quaternion());
  const seen = new Vector3(along.x, along.y, along.z)
    .applyQuaternion(turn)
    .applyQuaternion(eye.clone().invert());
  const roll = Math.hypot(seen.x, seen.y) < 0.05 ? 0 : Math.atan2(seen.y, seen.x);
  const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll);
  handle.quaternion.copy(turn.invert().multiply(eye).multiply(spin));
};
