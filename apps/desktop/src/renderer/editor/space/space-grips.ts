/** Dragging the grips of the selected element in 3D (M10.9, grips3d.ts). */
import { seriesSource, type LevelId, type Model } from "@grafita/core";
import { pixelAt } from "@grafita/render3d";
import { parseTyped } from "../typed-input.ts";
import { copiesOf } from "./blocks.ts";
import { GRIP_MIN, grips3d, type Grip3d } from "./grips3d.ts";
import { alongAxis, distanceToRay } from "./ray-geometry.ts";
import type { SpaceParts } from "./space-parts.ts";
import { levelHeight } from "./space-place.ts";
import type { SpaceEvent } from "./space-types.ts";

const GRAB_PIXELS = 9;
/** A dragged dimension goes in centimetres; a typed one is exact. */
const STEP = 10;

export interface SpaceGrips {
  readonly under: (event: SpaceEvent) => boolean;
  /** Takes the grip under the pointer; false when there is none. */
  readonly take: (event: SpaceEvent) => boolean;
  readonly drag: (event: SpaceEvent) => void;
  readonly drop: (event: SpaceEvent) => void;
  readonly typed: (text: string) => boolean;
  readonly release: () => void;
  /** Puts the selection's grips on the view. */
  readonly settle: () => void;
}

interface Held {
  readonly grip: Grip3d;
  /** Where along the axis the pointer took it. */
  readonly from: number;
}

/** The copy the grips stand on; none for a pavimento tipo that is not entered. */
const levelFor = (model: Model, entered: LevelId | undefined, own: LevelId) => {
  if (copiesOf(model, own) === 1) return own;
  return entered !== undefined && seriesSource(model, entered) === own ? entered : undefined;
};

const gripsOf = ({ store, setup, scene }: SpaceParts): readonly Grip3d[] => {
  const { selection, toolId, space } = store.get();
  const [id] = selection;
  const model = setup.document.model();
  const element = id === undefined ? undefined : model.elements.get(id);
  if (element === undefined || selection.size > 1 || toolId !== setup.defaultTool) return [];
  const level = levelFor(model, space.blocks.level, element.levelId);
  if (level === undefined) return [];
  return grips3d(model, element, levelHeight(model, level, scene().explode));
};

const nearest = (grips: readonly Grip3d[], { ray }: SpaceEvent): Grip3d | undefined =>
  grips
    .map((grip) => ({ grip, pixels: distanceToRay(ray, grip.at) / pixelAt(ray, grip.at) }))
    .filter(({ pixels }) => pixels <= GRAB_PIXELS)
    .sort((a, b) => a.pixels - b.pixels)[0]?.grip;

const valueAt = ({ grip, from }: Held, { ray }: SpaceEvent): number | undefined => {
  const now = alongAxis(ray, grip.at, grip.axis);
  if (now === undefined) return undefined;
  return Math.max(GRIP_MIN, Math.round((grip.value + now - from) / STEP) * STEP);
};

const showDrag = ({ store, setup, show, driver }: SpaceParts, grip: Grip3d, value: number) => {
  const { level } = store.get().space.blocks;
  show({
    ghost: { command: grip.set(value), level, paint: false },
    readout: setup.format.length(value),
  });
  driver.publish();
};

/** Finds the grips again only when something they depend on changed. */
const createKeeper = (parts: SpaceParts) => {
  let grips: readonly Grip3d[] = [];
  let made: readonly unknown[] = [];
  return {
    grips: () => grips,
    settle: (): void => {
      const { selection, toolId, space } = parts.store.get();
      const model = parts.setup.document.model();
      const key = [model, selection, toolId, space.blocks, parts.scene().explode];
      if (key.every((part, i) => part === made[i])) return;
      made = key;
      grips = gripsOf(parts);
      if (grips.length + space.grips.length > 0) parts.show({ grips: grips.map((g) => g.at) });
    },
  };
};

export const createSpaceGrips = (parts: SpaceParts): SpaceGrips => {
  const keeper = createKeeper(parts);
  let held: Held | undefined;
  const release = (): void => {
    held = undefined;
    parts.show({ ghost: undefined, readout: undefined });
  };
  const commit = ({ grip }: Held, value: number): void => {
    release();
    parts.driver.apply({ ...parts.store.get().step, command: grip.set(value) });
  };
  return {
    under: (event) => nearest(keeper.grips(), event) !== undefined,
    take: (event) => {
      const grip = nearest(keeper.grips(), event);
      if (grip === undefined) return false;
      held = { grip, from: alongAxis(event.ray, grip.at, grip.axis) ?? 0 };
      return true;
    },
    drag: (event) => {
      const value = held === undefined ? undefined : valueAt(held, event);
      if (held !== undefined && value !== undefined) showDrag(parts, held.grip, value);
    },
    drop: (event) => {
      const value = held === undefined ? undefined : valueAt(held, event);
      if (held === undefined || value === undefined || value === held.grip.value) release();
      else commit(held, value);
    },
    typed: (text) => {
      const value = parseTyped(text);
      if (held === undefined || value?.kind !== "number") return false;
      commit(held, value.value);
      return true;
    },
    release,
    settle: keeper.settle,
  };
};
