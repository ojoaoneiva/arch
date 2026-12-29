/// <reference lib="dom" />
/** Picking and photos of the 3D view (M2.7, M5C.3). */
import { Raycaster, Vector2, type Camera, type Group, type Plane, type Vector3 } from "three";
import type { ElementId, LevelId, Vec3 } from "@grafita/core";
import type { Hit3d, Ray3d } from "../scene/hit.ts";
import { pickable } from "../scene/selection-look.ts";
import type { Stage } from "./stage.ts";

export interface PickFrame {
  readonly camera: Camera;
  readonly objects: Group;
  readonly width: number;
  readonly height: number;
}

const rayFrom = (frame: Omit<PickFrame, "objects">, x: number, y: number): Raycaster => {
  const raycaster = new Raycaster();
  const ndc = new Vector2((x / frame.width) * 2 - 1, -(y / frame.height) * 2 + 1);
  raycaster.setFromCamera(ndc, frame.camera);
  return raycaster;
};

const vec = ({ x, y, z }: Vector3): Vec3 => ({ x, y, z });

/** The ray under the point and how much a pixel covers along it (scene/hit.ts). */
export const rayAt = (frame: Omit<PickFrame, "objects">, x: number, y: number): Ray3d => {
  const { ray } = rayFrom(frame, x, y);
  const perspective = frame.camera.projectionMatrix.elements[15] === 0;
  const perPixel = 2 / (frame.camera.projectionMatrix.elements[5] * frame.height);
  return {
    origin: vec(ray.origin),
    direction: vec(ray.direction),
    pixel: perspective ? 0 : perPixel,
    spread: perspective ? perPixel : 0,
  };
};

/** What is under the point (CSS pixels from the canvas corner), skipping paint skins. */
export const hitAt = (frame: PickFrame, x: number, y: number, plane?: Plane): Hit3d | undefined => {
  const raycaster = rayFrom(frame, x, y);
  // What the cut plane hides is not hit (M5C.6): the first hit on its kept side.
  const hit = raycaster
    .intersectObjects(pickable(frame.objects), false)
    .find((h) => plane === undefined || plane.distanceToPoint(h.point) >= 0);
  if (hit === undefined) return undefined;
  const normal = hit.face?.normal.clone() ?? raycaster.ray.direction.clone().negate();
  if (normal.dot(raycaster.ray.direction) > 0) normal.negate();
  return {
    source: hit.object.userData["source"] as ElementId,
    level: hit.object.userData["level"] as LevelId | undefined,
    point: vec(hit.point),
    normal: vec(normal),
  };
};

/** Bytes of a base64 data URL. */
export const pngBytes = (dataUrl: string): Uint8Array => {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

export const photoOf = (stage: Stage): Uint8Array =>
  pngBytes(stage.renderer.domElement.toDataURL("image/png"));
