/// <reference lib="dom" />
/**
 * The cut plane in the realistic views (M11.1): what is inside the clipping group is cut by the
 * GPU, shadows included, so moving the plane builds nothing again; only the black cut faces are
 * made anew (scene/cut-solids.ts).
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Vector3,
  type Ray,
} from "three";
import { ClippingGroup } from "three/webgpu";
import type { Solid } from "@grafita/views";
import type { CutPlane } from "../../scene/cut-plane.ts";
import { CUT_BLACK, cutFaces } from "../../scene/cut-solids.ts";
import { METRES_PER_MM, sceneGeometry } from "../../realistic/realistic-geometry.ts";
import { joined } from "../solid-batches.ts";

/** The plane in the scene's metres with Y up. */
export const scenePlane = ({ normal: n, constant }: CutPlane): Plane =>
  new Plane(new Vector3(n.x, n.z, -n.y), constant * METRES_PER_MM);

export interface LiveClip {
  /** What the plane cuts goes in here. */
  readonly group: ClippingGroup;
  /** The cut faces, outside it. */
  readonly faces: Mesh;
  readonly show: (plane: CutPlane | undefined, solids: readonly Solid[]) => void;
  /** The part of the ray on the kept side, in metres from its origin; none when all is cut. */
  readonly span: (ray: Ray) => readonly [near: number, far: number] | undefined;
  readonly dispose: () => void;
}

/** How far along a ray it is on the kept side of the plane. */
export const keptSpan = (plane: Plane, ray: Ray): readonly [number, number] | undefined => {
  const at = plane.distanceToPoint(ray.origin);
  const slope = plane.normal.dot(ray.direction);
  if (Math.abs(slope) < 1e-9) return at >= 0 ? [0, Infinity] : undefined;
  const t = -at / slope;
  if (at >= 0) return slope > 0 ? [0, Infinity] : [0, t];
  return slope > 0 ? [t, Infinity] : undefined;
};

const facesGeometry = (solids: readonly Solid[]): BufferGeometry => {
  const { positions } = joined(solids.map((s) => sceneGeometry(s.mesh)));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return geometry;
};

export const liveClip = (): LiveClip => {
  const group = new ClippingGroup();
  Object.assign(group, { clipShadows: true, enabled: false });
  const material = new MeshBasicMaterial({ side: DoubleSide, fog: false });
  material.color.setRGB(...CUT_BLACK);
  const faces = new Mesh(new BufferGeometry(), material);
  let plane: Plane | undefined;
  return {
    group,
    faces,
    show: (cut, solids) => {
      const made = cut === undefined ? [] : cutFaces(solids, cut);
      faces.geometry.dispose();
      Object.assign(faces, { geometry: facesGeometry(made), visible: made.length > 0 });
      if (cut === undefined) plane = undefined;
      else if (plane === undefined) plane = scenePlane(cut);
      else plane.copy(scenePlane(cut));
      Object.assign(group, {
        enabled: plane !== undefined,
        clippingPlanes: plane === undefined ? [] : [plane],
      });
    },
    span: (ray) => (plane === undefined ? [0, Infinity] : keptSpan(plane, ray)),
    dispose: () => {
      faces.geometry.dispose();
      material.dispose();
    },
  };
};
