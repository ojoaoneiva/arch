/// <reference lib="dom" />
/**
 * The cut faces of the 3D cut plane (M5C.6, M11.1), black as on the author's references. A cut opens
 * every solid it crosses; to fill the opening, each solid is drawn once more into the stencil
 * buffer, adding one where its back faces are and taking one away where its front faces are.
 * Along a ray that starts inside a solid at the plane, the solid's back faces outnumber its
 * front faces, so the count there is not zero: a square laid on the plane is then painted
 * only where the count is not zero, which is exactly the cut through the solids.
 */
import type { Group, Plane } from "three";
import {
  BackSide,
  DecrementWrapStencilOp,
  FrontSide,
  IncrementWrapStencilOp,
  Mesh,
  MeshBasicMaterial,
  NotEqualStencilFunc,
  AlwaysStencilFunc,
  PlaneGeometry,
  ReplaceStencilOp,
  Vector3,
  type Side,
} from "three";
import type { Sphere } from "../scene/camera-math.ts";

/** The colour of what the plane cuts (black since M11.1), unless the style has its own. */
export const CUT_COLOR = 0x0b0b0b;
/** The surface id the edge pass gives the cut faces. */
export const CUT_SURFACE_ID = 32;

const stencilMaterial = (side: Side, plane: Plane): MeshBasicMaterial => {
  const op = side === BackSide ? IncrementWrapStencilOp : DecrementWrapStencilOp;
  return new MeshBasicMaterial({
    side,
    clippingPlanes: [plane],
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    stencilWrite: true,
    stencilFunc: AlwaysStencilFunc,
    stencilFail: op,
    stencilZFail: op,
    stencilZPass: op,
  });
};

/** The stencil test of the square on the plane: painted where the count is not zero, which
 * it then sets back to zero for the next frame. Shared with the edge pass. */
export const CAP_STENCIL = {
  stencilWrite: true,
  stencilRef: 0,
  stencilFunc: NotEqualStencilFunc,
  stencilFail: ReplaceStencilOp,
  stencilZFail: ReplaceStencilOp,
  stencilZPass: ReplaceStencilOp,
} as const;

export interface CapLook {
  readonly sphere: Sphere;
  readonly color: number;
}

const capSquare = (plane: Plane, { sphere, color }: CapLook): Mesh => {
  const size = sphere.radius * 4;
  const square = new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ color, ...CAP_STENCIL }),
  );
  const center = new Vector3(sphere.center.x, sphere.center.y, sphere.center.z);
  const point = plane.projectPoint(center, new Vector3());
  square.position.copy(point);
  square.lookAt(point.clone().sub(plane.normal));
  Object.assign(square, { renderOrder: 2 });
  square.userData["surfaceId"] = CUT_SURFACE_ID;
  square.userData["cap"] = true;
  return square;
};

/** Frees what `fill` made (the solids' geometry belongs to the scene and stays). */
export const clearCaps = (caps: Group): void => {
  for (const child of [...caps.children]) {
    if (!(child instanceof Mesh)) continue;
    const mesh = child as Mesh<PlaneGeometry, MeshBasicMaterial>;
    mesh.material.dispose(); // shared by the copies: a second dispose is a no-op
    if (mesh.userData["cap"] === true) mesh.geometry.dispose();
    caps.remove(child);
  }
};

/** The stencil copies of the opaque solids and the painted square, for `plane`. */
export const fillCaps = (caps: Group, objects: Group, plane: Plane, look: CapLook): void => {
  clearCaps(caps);
  const back = stencilMaterial(BackSide, plane);
  const front = stencilMaterial(FrontSide, plane);
  for (const child of objects.children) {
    const { surfaceId, open } = child.userData as { surfaceId?: number; open?: boolean };
    if (!(child instanceof Mesh) || !child.visible || surfaceId === undefined || open === true)
      continue;
    for (const material of [back, front]) {
      const copy = new Mesh(child.geometry, material);
      Object.assign(copy, { renderOrder: 1 });
      copy.userData["keep"] = true;
      caps.add(copy);
    }
  }
  caps.add(capSquare(plane, look));
};
