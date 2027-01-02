/**
 * Aiming a spot in 3D (M11.6): the selected light shows its cone and a handle ahead of it; the
 * handle turns around the lamp and the light follows.
 *
 * The handle lives on a sphere around the lamp. The pointer is a ray, which goes into a sphere
 * at one point and out at another; the handle takes the one nearer to where it was, so it does
 * not jump to the far side. A ray that misses the sphere gives the direction of its nearest
 * point, so the handle keeps following outside.
 */
import {
  DEVICE,
  setElementProps,
  type Command,
  type DeviceProps,
  type Element,
  type Vec3,
} from "@grafita/core";
import { pixelAt } from "@grafita/render3d";
import { lightDirection, lightOf } from "@grafita/views";
import { distanceToRay, type Ray } from "./ray-geometry.ts";
import type { SpaceParts } from "./space-parts.ts";
import { levelHeight } from "./space-place.ts";
import type { SpaceAim, SpaceEvent } from "./space-types.ts";

const GRAB_PIXELS = 10;
/** The cone is drawn this long at most, or it would cross the house. */
const REACH = 1500;
const DEGREE = Math.PI / 180;

export interface SpaceAiming {
  readonly under: (event: SpaceEvent) => boolean;
  readonly take: (event: SpaceEvent) => boolean;
  readonly drag: (event: SpaceEvent) => void;
  readonly drop: () => void;
  readonly release: () => void;
  readonly settle: () => void;
}

const minus = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
};

export const tipOf = ({ from, toward, reach }: SpaceAim): Vec3 => ({
  x: from.x + toward.x * reach,
  y: from.y + toward.y * reach,
  z: from.z + toward.z * reach,
});

/** The way from the lamp to where the ray meets the handle's sphere. */
export const aimedAt = (ray: Ray, aim: SpaceAim): Vec3 => {
  const w = minus(aim.from, ray.origin);
  const middle = dot(w, ray.direction);
  const missed = dot(w, w) - middle * middle;
  const half = Math.sqrt(Math.max(0, aim.reach * aim.reach - missed));
  const ways = [middle - half, middle + half].map((t) =>
    unit(
      minus(
        {
          x: ray.origin.x + ray.direction.x * t,
          y: ray.origin.y + ray.direction.y * t,
          z: ray.origin.z + ray.direction.z * t,
        },
        aim.from,
      ),
    ),
  );
  const [near = aim.toward, far = aim.toward] = ways;
  return dot(near, aim.toward) >= dot(far, aim.toward) ? near : far;
};

/** The device turned so its light goes `toward`: its symbol turns with it in plan. */
export const aimCommand = (element: Element, toward: Vec3): Command => {
  const device = element.props as unknown as DeviceProps;
  const tilt = Math.round(Math.acos(Math.min(1, Math.max(-1, -toward.z))) / DEGREE);
  // Straight down or up has no side: the symbol stays as it was.
  const level = Math.hypot(toward.x, toward.y) > 0.02;
  const turn = Math.round(Math.atan2(toward.y, toward.x) / DEGREE) * DEGREE;
  return setElementProps(element.id, {
    ...element.props,
    rotation: level ? turn : device.rotation,
    light: { ...device.light, tilt },
  });
};

const spotOf = ({
  store,
  setup,
  scene,
}: SpaceParts): { element: Element; aim: SpaceAim } | undefined => {
  const { selection, toolId } = store.get();
  const model = setup.document.model();
  const [id] = selection;
  const element = id === undefined ? undefined : model.elements.get(id);
  if (element?.kind !== DEVICE || selection.size > 1 || toolId !== setup.defaultTool)
    return undefined;
  const device = element.props as unknown as DeviceProps;
  const light = lightOf(device);
  if (device.system !== "lighting" || light.shape !== "spot") return undefined;
  const z = levelHeight(model, element.levelId, scene().explode) + device.height;
  return {
    element,
    aim: {
      from: { x: device.position.x, y: device.position.y, z },
      toward: lightDirection(device.rotation, light.tilt),
      beam: light.beam,
      reach: Math.min(REACH, light.range),
    },
  };
};

export const createSpaceAim = (parts: SpaceParts): SpaceAiming => {
  let held: Element | undefined;
  let made: readonly unknown[] = [];
  const aim = (): SpaceAim | undefined => parts.store.get().space.aim;
  const over = ({ ray }: SpaceEvent): boolean => {
    const current = aim();
    if (current === undefined) return false;
    const tip = tipOf(current);
    return distanceToRay(ray, tip) / pixelAt(ray, tip) <= GRAB_PIXELS;
  };
  const release = (): void => {
    held = undefined;
    made = [];
  };
  return {
    under: over,
    take: (event) => {
      if (!over(event)) return false;
      held = spotOf(parts)?.element;
      return held !== undefined;
    },
    drag: ({ ray }) => {
      const current = aim();
      if (held === undefined || current === undefined) return;
      parts.show({ aim: { ...current, toward: aimedAt(ray, current) } });
      parts.driver.publish();
    },
    drop: () => {
      const [element, current] = [held, aim()];
      release();
      if (element === undefined || current === undefined) return;
      const command = aimCommand(element, current.toward);
      parts.driver.apply({ ...parts.store.get().step, command });
    },
    release,
    settle: () => {
      if (held !== undefined) return;
      const { selection, toolId } = parts.store.get();
      const key = [parts.setup.document.model(), selection, toolId, parts.scene().explode];
      if (key.every((part, i) => part === made[i])) return;
      made = key;
      const next = spotOf(parts)?.aim;
      if (next !== undefined || aim() !== undefined) parts.show({ aim: next });
    },
  };
};
