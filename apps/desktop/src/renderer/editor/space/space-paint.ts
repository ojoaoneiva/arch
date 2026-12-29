/** The paint bucket on the 3D view (M10.11, M10.13): paint-target.ts says what a face paints. */
import { finishMaterial } from "@grafita/views";
import { closedFloor } from "./blocks.ts";
import { paintTarget, type PaintTarget } from "./paint-target.ts";
import { SPACE_HINTS, type SpaceParts } from "./space-parts.ts";
import type { SpaceEvent } from "./space-types.ts";

export const PAINT_TOOL = "materials";

export interface SpacePaint {
  readonly active: () => boolean;
  readonly move: (event: SpaceEvent) => void;
  readonly click: (event: SpaceEvent) => void;
}

type Aim = { readonly hint: string } | { readonly target: PaintTarget };

const aimOf = ({ store, setup }: SpaceParts, { hit, shift }: SpaceEvent): Aim => {
  const model = setup.document.model();
  if (hit === undefined) return { hint: SPACE_HINTS.paint };
  if (closedFloor(model, store.get().space.blocks, hit) !== undefined)
    return { hint: SPACE_HINTS.enter };
  const target = paintTarget(model, hit, shift);
  return target === undefined ? { hint: SPACE_HINTS.noSurface } : { target };
};

const materialOf = ({ store, setup }: SpaceParts): string | undefined =>
  finishMaterial(store.get().defaults.material, setup.document.model().project)?.id;

/** Alt: the bucket takes the material of the face. */
const sample = ({ store, hint, driver }: SpaceParts, { current }: PaintTarget): void => {
  if (current === undefined) return;
  store.set({ defaults: { ...store.get().defaults, material: current } });
  hint(SPACE_HINTS.paint);
  driver.publish();
};

const paint = (parts: SpaceParts, target: PaintTarget): void => {
  const id = materialOf(parts);
  parts.show({ ghost: undefined });
  if (id === undefined) parts.hint(SPACE_HINTS.noMaterial);
  const { step } = parts.store.get();
  const done = id === undefined || target.current === id;
  parts.driver.apply(done ? step : { ...step, command: target.paint(id) });
};

/** Shows the face painted, and does nothing while the pointer stays on it. */
const createPreview = (parts: SpaceParts) => {
  let shown: string | undefined;
  return (target: PaintTarget | undefined): void => {
    const id = materialOf(parts);
    const useful = target !== undefined && id !== undefined && target.current !== id;
    const { ghost, blocks } = parts.store.get().space;
    const key = useful ? `${target.key}|${id}` : undefined;
    if (key === shown && (ghost === undefined) === (key === undefined)) return;
    shown = key;
    const { level } = blocks;
    parts.show({ ghost: useful ? { command: target.paint(id), level, paint: true } : undefined });
  };
};

export const createSpacePaint = (parts: SpaceParts): SpacePaint => {
  const preview = createPreview(parts);
  return {
    active: () => parts.store.get().toolId === PAINT_TOOL,
    move: (event) => {
      const aimed = aimOf(parts, event);
      preview("target" in aimed ? aimed.target : undefined);
      parts.hint("hint" in aimed ? aimed.hint : SPACE_HINTS.paint);
      parts.driver.publish();
    },
    click: (event) => {
      const aimed = aimOf(parts, event);
      if ("target" in aimed) (event.alt ? sample : paint)(parts, aimed.target);
      else {
        parts.hint(aimed.hint);
        parts.driver.publish();
      }
    },
  };
};
