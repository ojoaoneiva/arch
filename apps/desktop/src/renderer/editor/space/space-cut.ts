/**
 * The cut plane under the 3D pointer (M11.1, M11.2, ADR-079): its round handle is dragged along
 * the way the plane faces, and a click on the handle, on the outline or on the plane where no
 * element shows through selects it. The plane is the view's state: moving it is no command.
 */
import type { Vec3 } from "@grafita/core";
import { CUT_HANDLE_PIXELS, cutWidget, pixelAt, type CutWidget } from "@grafita/render3d";
import { cutEdited } from "../scene-state.ts";
import { alongAxis, distanceToRay, type Ray } from "./ray-geometry.ts";
import type { SpaceParts } from "./space-parts.ts";
import type { SpaceEvent } from "./space-types.ts";

const EDGE_PIXELS = 7;
/** The plane is dragged in centimetres; a typed position is exact. */
const STEP = 10;

export interface SpaceCut {
  readonly under: (event: SpaceEvent) => boolean;
  readonly take: (event: SpaceEvent) => boolean;
  readonly drag: (event: SpaceEvent) => void;
  /** Whether a click there means the plane. */
  readonly meant: (event: SpaceEvent) => boolean;
  readonly select: (on: boolean) => void;
}

const AXES = {
  longitudinal: { x: 0, y: 1, z: 0 },
  transversal: { x: 1, y: 0, z: 0 },
  horizontal: { x: 0, y: 0, z: 1 },
} as const;

const minus = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

interface OnPlane {
  readonly distance: number;
  /** Millimetres to the nearest edge; negative outside the rectangle. */
  readonly inside: number;
}

/** Where the ray meets the rectangle's plane, measured from its corner along its two sides. */
const onPlane = (ray: Ray, { corners, normal }: CutWidget): OnPlane | undefined => {
  const [a, b, , d] = corners;
  const t = dot(minus(a, ray.origin), normal) / dot(ray.direction, normal);
  if (!Number.isFinite(t) || t <= 0) return undefined;
  const { origin: o, direction: r } = ray;
  const p = minus({ x: o.x + r.x * t, y: o.y + r.y * t, z: o.z + r.z * t }, a);
  const gaps = [minus(b, a), minus(d, a)].flatMap((side) => {
    const length = Math.hypot(side.x, side.y, side.z);
    const along = dot(p, side) / length;
    return [along, length - along];
  });
  return { distance: t, inside: Math.min(...gaps) };
};

const widgetOf = ({ store, setup }: SpaceParts): CutWidget | undefined => {
  const { scene, toolId } = store.get();
  const { cut } = scene.settings;
  if (cut === undefined || cut.visible === false || scene.bounds === undefined) return undefined;
  return toolId === setup.defaultTool ? cutWidget(cut, scene.bounds, false) : undefined;
};

const overHandle = (widget: CutWidget | undefined, { ray }: SpaceEvent): boolean =>
  widget !== undefined &&
  distanceToRay(ray, widget.handle) / pixelAt(ray, widget.handle) <= CUT_HANDLE_PIXELS / 2 + 2;

const overPlane = (widget: CutWidget | undefined, event: SpaceEvent): boolean => {
  const { ray, hit } = event;
  const at = widget === undefined ? undefined : onPlane(ray, widget);
  if (at === undefined) return false;
  const pixel = ray.pixel + ray.spread * at.distance;
  if (at.inside < -EDGE_PIXELS * pixel) return false;
  if (hit === undefined) return true;
  const nearer = dot(minus(hit.point, ray.origin), ray.direction) < at.distance;
  return !nearer && Math.abs(at.inside) <= EDGE_PIXELS * pixel;
};

export const createSpaceCut = (parts: SpaceParts): SpaceCut => {
  let held: { readonly from: number; readonly position: number; readonly at: Vec3 } | undefined;
  const scene = () => parts.store.get().scene;
  const change = (patch: Partial<ReturnType<typeof scene>>): void => {
    parts.store.set({ scene: { ...scene(), ...patch } });
    parts.driver.publish();
  };
  return {
    under: (event) => overHandle(widgetOf(parts), event),
    take: (event) => {
      const widget = widgetOf(parts);
      const { cut } = scene().settings;
      if (widget === undefined || cut === undefined || !overHandle(widget, event)) return false;
      const from = alongAxis(event.ray, widget.handle, AXES[cut.direction]) ?? 0;
      held = { from, position: cut.position, at: widget.handle };
      return true;
    },
    drag: ({ ray }) => {
      const { settings, bounds } = scene();
      const { cut } = settings;
      if (held === undefined || cut === undefined || bounds === undefined) return;
      const now = alongAxis(ray, held.at, AXES[cut.direction]);
      if (now === undefined) return;
      const position = Math.round((held.position + now - held.from) / STEP) * STEP;
      change({ settings: { ...settings, cut: cutEdited(cut, { position }, bounds) } });
    },
    meant: (event) => {
      const widget = widgetOf(parts);
      return overHandle(widget, event) || overPlane(widget, event);
    },
    select: (cutSelected) => {
      if (scene().cutSelected !== cutSelected) change({ cutSelected });
    },
  };
};
