/// <reference lib="dom" />
/** Picking and photos of the 3D view (M2.7, M5C.3). */
import { Raycaster, Vector2, type Camera, type Group, type Plane } from "three";
import type { ElementId } from "@grafita/core";
import { pickable } from "../scene/selection-look.ts";
import type { Stage } from "./stage.ts";

export interface PickFrame {
  readonly camera: Camera;
  readonly objects: Group;
  readonly width: number;
  readonly height: number;
}

/** The element under the point (CSS pixels from the canvas corner), skipping paint skins. */
export const pickAt = (
  frame: PickFrame,
  x: number,
  y: number,
  plane?: Plane,
): ElementId | undefined => {
  const raycaster = new Raycaster();
  const ndc = new Vector2((x / frame.width) * 2 - 1, -(y / frame.height) * 2 + 1);
  raycaster.setFromCamera(ndc, frame.camera);
  // What the cut plane hides is not hit (M5C.6): the first hit on its kept side.
  const hit = raycaster
    .intersectObjects(pickable(frame.objects), false)
    .find((h) => plane === undefined || plane.distanceToPoint(h.point) >= 0);
  return hit?.object.userData["source"] as ElementId | undefined;
};

/** Bytes of a base64 data URL. */
export const pngBytes = (dataUrl: string): Uint8Array => {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

export const photoOf = (stage: Stage): Uint8Array =>
  pngBytes(stage.renderer.domElement.toDataURL("image/png"));
