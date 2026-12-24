/// <reference lib="dom" />
/**
 * The navigation controller (M7.2), shared by the working viewport and the live realistic one:
 * keyboard in the orbit, walking with collision, smooth camera moves. It speaks in model
 * millimetres with Z up through a host that reads and sets the camera, so each engine keeps its
 * own scene axes. A frame loop runs only while keys are held or a move is under way.
 */
import type { ElementId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { collisionWorld, type CollisionWorld } from "../navigation/collision-world.ts";
import { orbitStep } from "../navigation/orbit-keys.ts";
import { poseAt, tween, type Pose, type Tween } from "../navigation/camera-tween.ts";
import {
  enterWalk,
  EYE_HEIGHT,
  isMoving,
  keysToInput,
  lookBy,
  NAVIGATION_KEYS,
  speedBy,
  stepWalk,
  walkTarget,
  type WalkState,
} from "../navigation/walk.ts";

export type NavigationMode = "orbit" | "walk";

export interface WalkOptions {
  readonly height: number;
  readonly fly: boolean;
}

export interface NavigatorHost {
  readonly canvas: HTMLCanvasElement;
  readonly pose: () => Pose;
  readonly setPose: (pose: Pose) => void;
  /** The orbit's mouse controls on or off (off while walking). */
  readonly orbit: (on: boolean) => void;
  readonly draw: () => void;
}

export interface NavigationState {
  readonly mode: NavigationMode;
  readonly speed: number;
  readonly height: number;
  readonly fly: boolean;
}

export interface Navigator {
  readonly setMode: (mode: NavigationMode) => void;
  readonly setWalk: (options: WalkOptions) => void;
  readonly setSolids: (solids: readonly Solid[], passable: ReadonlySet<ElementId>) => void;
  /** Glides the camera to `pose` (the view cube, framing, saved views). */
  readonly glide: (pose: Pose) => void;
  readonly state: () => NavigationState;
  readonly dispose: () => void;
}

interface Inner {
  mode: NavigationMode;
  walk: WalkState | undefined;
  options: WalkOptions;
  speed: number;
  keys: Set<string>;
  move: Tween | undefined;
  frame: number | undefined;
  last: number;
  drag: { x: number; y: number } | undefined;
  solids: readonly Solid[];
  passable: ReadonlySet<ElementId>;
  world: CollisionWorld | undefined;
}

const worldOf = (inner: Inner): CollisionWorld => {
  const world = inner.world ?? collisionWorld(inner.solids, { passable: inner.passable });
  Object.assign(inner, { world });
  return world;
};

const applyWalk = (host: NavigatorHost, walk: WalkState): void => {
  host.setPose({ eye: walk.eye, target: walkTarget(walk) });
};

const tick = (host: NavigatorHost, inner: Inner, now: number): boolean => {
  const seconds = Math.min(0.1, (now - inner.last) / 1000);
  Object.assign(inner, { last: now });
  if (inner.move !== undefined) {
    const { pose, done } = poseAt(inner.move, now);
    host.setPose(pose);
    if (done) Object.assign(inner, { move: undefined });
    return !done;
  }
  const input = keysToInput(inner.keys);
  if (!isMoving(input)) return false;
  if (inner.walk === undefined) {
    host.setPose(orbitStep(host.pose(), input, seconds));
    return true;
  }
  const world = inner.walk.fly ? undefined : worldOf(inner);
  const walk = stepWalk(inner.walk, input, seconds, world);
  Object.assign(inner, { walk });
  applyWalk(host, walk);
  return true;
};

const loop = (host: NavigatorHost, inner: Inner): void => {
  if (inner.frame !== undefined) return;
  Object.assign(inner, { last: performance.now() });
  const step = (now: number): void => {
    const more = tick(host, inner, now);
    host.draw();
    Object.assign(inner, { frame: more ? requestAnimationFrame(step) : undefined });
  };
  Object.assign(inner, { frame: requestAnimationFrame(step) });
};

const enter = (host: NavigatorHost, inner: Inner, mode: NavigationMode): void => {
  Object.assign(inner, { move: undefined, mode });
  host.orbit(mode === "orbit");
  if (mode === "orbit") {
    Object.assign(inner, { walk: undefined });
    return;
  }
  const world = inner.options.fly ? undefined : worldOf(inner);
  const entered = enterWalk(host.pose(), world, inner.options.height);
  const walk = { ...entered, speed: inner.speed, fly: inner.options.fly };
  Object.assign(inner, { walk });
  applyWalk(host, walk);
  host.draw();
};

type Listener = [keyof HTMLElementEventMap, (event: never) => void];

const keyListeners = (host: NavigatorHost, inner: Inner, leave: () => void): Listener[] => {
  const down = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "Escape" && inner.mode === "walk") {
      event.stopPropagation();
      leave();
      return;
    }
    if (event.code.startsWith("Shift")) inner.keys.add(event.code);
    if (!NAVIGATION_KEYS.has(event.code)) return;
    event.preventDefault();
    event.stopPropagation();
    inner.keys.add(event.code);
    Object.assign(inner, { move: undefined });
    loop(host, inner);
  };
  const up = (event: KeyboardEvent): void => {
    inner.keys.delete(event.code);
  };
  const blur = (): void => {
    inner.keys.clear();
  };
  return [
    ["keydown", down],
    ["keyup", up],
    ["blur", blur],
  ];
};

const pointerListeners = (host: NavigatorHost, inner: Inner): Listener[] => {
  const down = (event: PointerEvent): void => {
    Object.assign(inner, { move: undefined });
    if (inner.walk !== undefined && event.button === 0)
      Object.assign(inner, { drag: { x: event.clientX, y: event.clientY } });
    host.canvas.focus({ preventScroll: true });
  };
  const move = (event: PointerEvent): void => {
    if (inner.drag === undefined || inner.walk === undefined) return;
    Object.assign(inner, {
      walk: lookBy(inner.walk, event.clientX - inner.drag.x, event.clientY - inner.drag.y),
    });
    Object.assign(inner, { drag: { x: event.clientX, y: event.clientY } });
    applyWalk(host, inner.walk);
    host.draw();
  };
  const up = (): void => {
    Object.assign(inner, { drag: undefined });
  };
  const wheel = (event: WheelEvent): void => {
    if (inner.walk === undefined) return;
    event.preventDefault();
    Object.assign(inner, { walk: speedBy(inner.walk, event.deltaY) });
    Object.assign(inner, { speed: inner.walk.speed });
  };
  return [
    ["pointerdown", down],
    ["pointermove", move],
    ["pointerup", up],
    ["wheel", wheel],
  ];
};

const initial = (): Inner => ({
  mode: "orbit",
  walk: undefined,
  options: { height: EYE_HEIGHT, fly: false },
  speed: 1,
  keys: new Set(),
  move: undefined,
  frame: undefined,
  last: 0,
  drag: undefined,
  solids: [],
  passable: new Set(),
  world: undefined,
});

const stateOf = (inner: Inner): NavigationState => ({
  mode: inner.mode,
  speed: inner.speed,
  height: inner.options.height,
  fly: inner.options.fly,
});

export const createNavigator = (
  host: NavigatorHost,
  onMode?: (state: NavigationState) => void,
): Navigator => {
  const inner = initial();
  /** Reports only real changes, so a listener that sets the mode back does not loop. */
  const setMode = (mode: NavigationMode): void => {
    if (mode === inner.mode) return;
    enter(host, inner, mode);
    onMode?.(stateOf(inner));
  };
  const listeners = [
    ...keyListeners(host, inner, () => {
      setMode("orbit");
    }),
    ...pointerListeners(host, inner),
  ];
  Object.assign(host.canvas, { tabIndex: 0 });
  for (const [type, listener] of listeners)
    host.canvas.addEventListener(type, listener as EventListener, {
      passive: type.startsWith("pointer"),
    });
  return {
    setMode,
    setWalk: (options) => {
      Object.assign(inner, { options: options });
      if (inner.walk === undefined) return;
      const eye = { ...inner.walk.eye, z: inner.walk.eye.z - inner.walk.height + options.height };
      Object.assign(inner, {
        walk: { ...inner.walk, eye, height: options.height, fly: options.fly },
      });
      applyWalk(host, inner.walk);
      host.draw();
    },
    setSolids: (solids, passable) => {
      if (solids === inner.solids && passable === inner.passable) return;
      Object.assign(inner, { solids, passable, world: undefined });
    },
    glide: (pose) => {
      setMode("orbit");
      Object.assign(inner, { move: tween(host.pose(), pose, performance.now()) });
      loop(host, inner);
    },
    state: () => stateOf(inner),
    dispose: () => {
      if (inner.frame !== undefined) cancelAnimationFrame(inner.frame);
      for (const [type, listener] of listeners)
        host.canvas.removeEventListener(type, listener as EventListener);
    },
  };
};
