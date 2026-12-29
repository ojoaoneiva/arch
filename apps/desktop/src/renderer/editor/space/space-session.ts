/**
 * Editing on the 3D view (M10.6 to M10.13, ADR-068): the pointer's ray and what it met go to
 * the active tool. Selecionar picks elements and whole blocks, drags what is selected and its
 * grips; the modify tools work on the plan at the base point's height; Materiais paints faces.
 * Everything changes the model through the same commands as the plan (rule 2).
 */
import { NO_BLOCKS } from "./blocks.ts";
import { ghostSolids } from "./space-ghost.ts";
import { createSpaceGrips, type SpaceGrips } from "./space-grips.ts";
import { createSpaceMove, type SpaceMove } from "./space-move.ts";
import { createSpacePaint, type SpacePaint } from "./space-paint.ts";
import { SPACE_HINTS, type SpaceDeps, type SpaceParts } from "./space-parts.ts";
import { enterAt, hoverAt, leaveBlock, onSelected, pickAt } from "./space-picker.ts";
import type {
  SpaceActions,
  SpaceCursor,
  SpaceEvent,
  SpaceHover,
  SpaceScene,
} from "./space-types.ts";

export interface Space {
  readonly actions: SpaceActions;
  readonly typed: (text: string) => boolean;
  /** Gives up a drag in progress; false when there is none. */
  readonly cancel: () => boolean;
  /** Called before the interface hears of a change: drops what no longer holds. */
  readonly settle: () => void;
}

/** The pointer's gesture on the 3D view, field by field. */
interface Gesture {
  readonly parts: SpaceParts;
  readonly tools: {
    readonly move: SpaceMove;
    readonly grips: SpaceGrips;
    readonly paint: SpacePaint;
  };
  scene: SpaceScene;
  last: SpaceEvent | undefined;
  press: SpaceEvent | undefined;
  drag: "grip" | "press" | "move" | undefined;
  /** Selecionar lent the drag to Mover, and takes it back after. */
  lent: boolean;
}

const partsOf = (deps: SpaceDeps, scene: () => SpaceScene): SpaceParts => ({
  ...deps,
  scene,
  show: (patch) => {
    deps.store.set({ space: { ...deps.store.get().space, ...patch } });
  },
  hint: (hintKey) => {
    deps.store.set({ step: { ...deps.store.get().step, hintKey } });
  },
});

const toolOf = ({ parts }: Gesture): string | undefined => parts.store.get().toolId;
const selecting = (g: Gesture): boolean => toolOf(g) === g.parts.setup.defaultTool;

const cursorAt = (g: Gesture, event: SpaceEvent): SpaceCursor => {
  if (g.tools.paint.active()) return "bucket";
  if (!selecting(g)) return "crosshair";
  return g.tools.grips.under(event) || onSelected(g.parts, event) ? "move" : "grab";
};

const sameHover = (a: SpaceHover | undefined, b: SpaceHover | undefined): boolean =>
  a?.id === b?.id && a?.level === b?.level;

/** The pointer passes over: the outline and cursor, or the preview of what a tool holds. */
const point = (g: Gesture, event: SpaceEvent): void => {
  const { move, paint } = g.tools;
  const { store, show, driver } = g.parts;
  const { space } = store.get();
  const cursor = cursorAt(g, event);
  const found = move.travelling() || paint.active() ? undefined : hoverAt(g.parts, event);
  const hover = sameHover(found, space.hover) ? space.hover : found;
  const same = cursor === space.cursor && hover === space.hover;
  if (!same) show({ cursor, hover });
  if (paint.active()) paint.move(event);
  else if (move.travelling()) move.move(event);
  else if (!same) driver.publish();
};

const startMove = (g: Gesture, event: SpaceEvent, from: SpaceEvent): void => {
  Object.assign(g, { drag: "move" });
  Object.assign(g, { lent: selecting(g) });
  if (g.lent) g.parts.activate("move");
  g.parts.show({ hover: undefined });
  g.tools.move.click(from);
  g.tools.move.move(event);
};

const endDrag = (g: Gesture): void => {
  const { lent } = g;
  Object.assign(g, { drag: undefined, press: undefined, lent: false });
  if (lent) g.parts.activate(undefined);
};

/** What the press takes: a grip, or a selected element that Selecionar and Mover drag. */
const taken = (g: Gesture, event: SpaceEvent): Gesture["drag"] => {
  if (selecting(g) && g.tools.grips.take(event)) return "grip";
  const drags = selecting(g) || (toolOf(g) === "move" && !g.tools.move.travelling());
  return drags && onSelected(g.parts, event) ? "press" : undefined;
};

const dragTo = (g: Gesture, event: SpaceEvent): void => {
  if (g.drag === "grip") g.tools.grips.drag(event);
  else if (g.drag === "press" && g.press !== undefined) startMove(g, event, g.press);
  else if (g.drag === "move") g.tools.move.move(event);
};

const click = (g: Gesture, event: SpaceEvent): void => {
  const { move, paint, grips } = g.tools;
  Object.assign(g, { last: event });
  if (g.drag === "grip") grips.release();
  endDrag(g);
  if (selecting(g)) pickAt(g.parts, event);
  else if (paint.active()) paint.click(event);
  else if (move.active()) move.click(event);
  else {
    g.parts.hint(SPACE_HINTS.planOnly);
    g.parts.driver.publish();
  }
};

/** An isolated level is entered at once: there is nothing else to tell it from. */
const setScene = (g: Gesture, next: SpaceScene): void => {
  const { isolated, explode } = g.scene;
  if (next.isolated === isolated && next.explode === explode) return;
  Object.assign(g, { scene: next });
  if (next.isolated !== isolated)
    g.parts.show({ blocks: next.isolated === undefined ? NO_BLOCKS : { level: next.isolated } });
  g.parts.driver.publish();
};

const actionsOf = (g: Gesture): SpaceActions => ({
  setScene: (next) => {
    setScene(g, next);
  },
  isolate: (asked) => {
    if (g.parts.store.get().space.asked === asked) return;
    g.parts.show({ asked });
    g.parts.driver.publish();
  },
  down: (event) => {
    Object.assign(g, { press: event });
    Object.assign(g, { drag: taken(g, event) });
    return g.drag !== undefined;
  },
  move: (event, dragging) => {
    Object.assign(g, { last: event });
    if (dragging) dragTo(g, event);
    else point(g, event);
  },
  drop: (event) => {
    if (g.drag === "grip") g.tools.grips.drop(event);
    else if (g.drag === "move") g.tools.move.click(event);
    endDrag(g);
    g.parts.driver.publish();
  },
  click: (event) => {
    click(g, event);
  },
  enter: (event) => {
    if (!g.tools.move.travelling()) enterAt(g.parts, event, !selecting(g));
  },
  out: () => {
    Object.assign(g, { last: undefined });
    if (g.drag !== undefined || g.parts.store.get().space.hover === undefined) return;
    g.parts.show({ hover: undefined });
    g.parts.driver.publish();
  },
  lock: (axis) => g.last !== undefined && g.tools.move.lock(axis, g.last),
  leave: () => selecting(g) && leaveBlock(g.parts),
  ghostSolids: (filter) => ghostSolids(g.parts.setup, g.parts.store.get().space.ghost, filter),
});

const settle = ({ parts, tools }: Gesture): void => {
  tools.move.settle();
  tools.grips.settle();
  const { selection, space } = parts.store.get();
  const { ghost, blocks } = space;
  if (ghost?.paint === true && !tools.paint.active()) parts.show({ ghost: undefined });
  // Picking an element elsewhere (the plan, the navigator) lets go of the block.
  if (blocks.picked !== undefined && selection.size > 0)
    parts.show({ blocks: { ...blocks, picked: undefined } });
};

const cancel = (g: Gesture): boolean => {
  if (g.drag !== "grip" && g.drag !== "move") return false;
  const { driver } = g.parts;
  g.tools.grips.release();
  if (driver.busy()) driver.leaveSequence();
  endDrag(g);
  driver.publish();
  return true;
};

export const createSpace = (deps: SpaceDeps): Space => {
  const parts = partsOf(deps, () => g.scene);
  const g: Gesture = {
    parts,
    tools: {
      move: createSpaceMove(parts),
      grips: createSpaceGrips(parts),
      paint: createSpacePaint(parts),
    },
    scene: { isolated: undefined, explode: undefined },
    last: undefined,
    press: undefined,
    drag: undefined,
    lent: false,
  };
  return {
    actions: actionsOf(g),
    typed: (text) => {
      const done = g.tools.grips.typed(text) || g.tools.move.typed(text);
      if (done) endDrag(g);
      return done;
    },
    cancel: () => cancel(g),
    settle: () => {
      settle(g);
    },
  };
};
