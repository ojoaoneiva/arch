/**
 * What the 3D view draws over the model while it is edited (M10.6 to M10.11): the outline of the
 * element under the cursor, the preview of a move or of paint, guide lines and the grips of the
 * selection. Rebuilt whole when it changes: it holds a few elements, never the model.
 */
import type { Group } from "three";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Camera,
  type Material,
} from "three";
import type { Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { cutWidgetObjects, faceHandle, type CutWidget } from "./cut-widget.ts";
import { SELECTION_COLOR } from "./selection-look.ts";
import { EDGE_ANGLE_DEG } from "./styles.ts";

export interface OverlayLine {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly color: number;
}

export interface Overlay3d {
  /** Outlined under the cursor. */
  readonly hover?: readonly Solid[] | undefined;
  /** The elements as they would be, translucent; one with a colour shows it (paint). */
  readonly ghost?: readonly Solid[] | undefined;
  readonly lines?: readonly OverlayLine[] | undefined;
  readonly grips?: readonly Vec3[] | undefined;
  /** The cut plane, when the view shows it (M11.1). */
  readonly plane?: CutWidget | undefined;
}

/** Side of a grip on screen, in CSS pixels. */
const GRIP_PIXELS = 10;

const plainGeometry = (solid: Solid): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(solid.mesh.positions), 3));
  geometry.setIndex([...solid.mesh.indices]);
  return geometry;
};

const outlineOf = (solid: Solid): LineSegments => {
  const geometry = plainGeometry(solid);
  const edges = new EdgesGeometry(geometry, EDGE_ANGLE_DEG);
  geometry.dispose();
  return new LineSegments(edges, new LineBasicMaterial({ color: SELECTION_COLOR }));
};

const ghostOf = (solid: Solid): Mesh => {
  const color = new Color(SELECTION_COLOR);
  if (solid.color !== undefined) color.setRGB(...solid.color, "srgb");
  return new Mesh(
    plainGeometry(solid),
    new MeshBasicMaterial({
      color,
      side: DoubleSide,
      transparent: true,
      opacity: solid.color === undefined ? 0.35 : 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
};

const lineOf = ({ a, b, color }: OverlayLine): LineSegments => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([a.x, a.y, a.z, b.x, b.y, b.z]), 3),
  );
  return new LineSegments(geometry, new LineBasicMaterial({ color, depthTest: false }));
};

const gripOf = (at: Vec3): Mesh => {
  const grip = new Mesh(
    new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial({ color: SELECTION_COLOR, depthTest: false }),
  );
  grip.position.set(at.x, at.y, at.z);
  grip.userData["grip"] = true;
  return grip;
};

/** Takes everything off the group and frees it. */
export const clearOverlay = (group: Group): void => {
  for (const child of [...group.children]) {
    group.remove(child);
    const drawn = child as unknown as { geometry: BufferGeometry; material: Material };
    drawn.geometry.dispose();
    drawn.material.dispose();
  }
};

export const fillOverlay = (group: Group, overlay: Overlay3d): void => {
  clearOverlay(group);
  const meshes = (solids: readonly Solid[] | undefined): readonly Solid[] =>
    (solids ?? []).filter((s) => s.mesh.indices.length > 0);
  const drawn = [
    ...meshes(overlay.ghost).map(ghostOf),
    ...meshes(overlay.ghost)
      .filter((s) => s.color === undefined)
      .map(outlineOf),
    ...meshes(overlay.hover).map(outlineOf),
    ...(overlay.lines ?? []).map(lineOf),
    ...(overlay.grips ?? []).map(gripOf),
    ...(overlay.plane === undefined ? [] : cutWidgetObjects(overlay.plane)),
  ];
  // `add()` without arguments is an error in Three.js.
  if (drawn.length > 0) group.add(...drawn);
  for (const child of group.children) {
    const onTop = child instanceof LineSegments || child.userData["grip"] === true;
    Object.assign(child, { renderOrder: onTop ? 21 : 20, frustumCulled: false });
  }
};

/**
 * Keeps the grips the same size on screen: a length L at distance d covers L · k / d pixels in
 * perspective (k = the projection's scale times half the height), and L · k in the axonometric.
 */
export const fitGrips = (group: Group, camera: Camera, height: number): void => {
  const k = (camera.projectionMatrix.elements[5] * height) / 2;
  const perspective = camera.projectionMatrix.elements[15] === 0;
  for (const child of group.children) {
    if (child.userData["grip"] !== true) continue;
    const world = child.getWorldPosition(child.position.clone());
    const distance = perspective ? world.distanceTo(camera.position) : 1;
    // The group may be scaled (metres in the live view): the size is set in the group's units.
    const pixels = (child.userData["pixels"] as number | undefined) ?? GRIP_PIXELS;
    child.scale.setScalar((pixels * distance) / k / group.scale.x);
    faceHandle(child, camera);
  }
};
