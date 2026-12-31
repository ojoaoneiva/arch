/**
 * Editing on the 3D view (M10.6 to M10.13, ADR-068): the pointer's ray and what it met go to
 * the active tool. Selecionar picks elements and whole blocks, drags what is selected and its
 * grips; the modify tools work on the plan at the base point's height; Materiais paints faces.
 * Everything changes the model through the same commands as the plan (rule 2).
 */
import { NO_BLOCKS } from "./blocks.ts";
import { createSpaceAim, type SpaceAiming } from "./space-aim.ts";
import { createSpaceLight, type SpaceLight } from "./space-light.ts";
import { createSpaceCut, type SpaceCut } from "./space-cut.ts";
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
    readonly cut: SpaceCut;
    readonly aim: SpaceAiming;
    readonly light: SpaceLight;
  };
  scene: SpaceScene;
  last: SpaceEvent | undefined;
  press: SpaceEvent | undefined;
  drag: "grip" | "press" | "move" | "cut" | "aim" | undefined;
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
  const { grips, cut, aim } = g.tools;
  const held = grips.under(event) || cut.under(event) || aim.under(event);
  return held || onSelected(g.parts, event) ? "move" : "grab";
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
  const { cut, aim, grips } = g.tools;
  if (selecting(g)) {
    if (cut.take(event)) return "cut";
    if (aim.take(event)) return "aim";
    if (grips.take(event)) return "grip";
  }
  const drags = selecting(g) || (toolOf(g) === "move" && !g.tools.move.travelling());
  return drags && onSelected(g.parts, event) ? "press" : undefined;
};

const dragTo = (g: Gesture, event: SpaceEvent): void => {
  if (g.drag === "cut") g.tools.cut.drag(event);
  else if (g.drag === "aim") g.tools.aim.drag(event);
  else if (g.drag === "grip") g.tools.grips.drag(event);
  else if (g.drag === "press" && g.press !== undefined) startMove(g, event, g.press);
  else if (g.drag === "move") g.tools.move.move(event);
};

/** Selecionar: the cut plane where the click means it (M11.2), else the element. */
const choose = ({ parts, tools }: Gesture, event: SpaceEvent): void => {
  const plane = tools.cut.meant(event);
  if (plane) parts.driver.apply({ ...parts.store.get().step, selection: new Set() });
  else pickAt(parts, event);
  tools.cut.select(plane);
};

const click = (g: Gesture, event: SpaceEvent): void => {
  const { move, paint, grips } = g.tools;
  Object.assign(g, { last: event });
  if (g.drag === "grip") grips.release();
  if (g.drag === "aim") g.tools.aim.release();
  endDrag(g);
  if (selecting(g)) choose(g, event);
  else if (paint.active()) paint.click(event);
  else if (move.active()) move.click(event);
  else if (!g.tools.light.click(event)) {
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
    g.parts.store.set({ pane: "scene" });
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
    else if (g.drag === "aim") g.tools.aim.drop();
    else if (g.drag === "move") g.tools.move.click(event);
    endDrag(g);
    g.parts.driver.publish();
  },
  click: (event) => {
    click(g, event);
  },
  pick: (event) => {
    const { hit } = event;
    if (hit === undefined || g.parts.store.get().selection.has(hit.source)) return;
    pickAt(g.parts, event);
    g.tools.cut.select(false);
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
  tools.aim.settle();
  const { selection, space } = parts.store.get();
  const { ghost, blocks } = space;
  if (ghost?.paint === true && !tools.paint.active()) parts.show({ ghost: undefined });
  // Picking an element elsewhere (the plan, the navigator) lets go of the block.
  if (blocks.picked !== undefined && selection.size > 0)
    parts.show({ blocks: { ...blocks, picked: undefined } });
};

const cancel = (g: Gesture): boolean => {
  if (g.drag !== "grip" && g.drag !== "move" && g.drag !== "aim") return false;
  const { driver } = g.parts;
  g.tools.grips.release();
  g.tools.aim.release();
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
      cut: createSpaceCut(parts),
      aim: createSpaceAim(parts),
      light: createSpaceLight(parts),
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
