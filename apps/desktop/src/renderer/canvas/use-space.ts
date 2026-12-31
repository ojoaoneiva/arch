/**
 * The pointer on the 3D view (M10.6 to M10.11, ADR-068): the ray and what it met go to the
 * session, once per frame at most, and nothing goes while the camera turns. What the session
 * answers (hover, preview, guides, grips) is drawn over the model.
 */
import type { Model } from "@grafita/core";
import { cutWidget, type Overlay3d, type OverlayLine, type Renderer3d } from "@grafita/render3d";
import { finishMaterial, type Solid, type SolidFilter } from "@grafita/views";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { coneLines } from "./aim-cone.ts";
import { tipOf } from "../editor/space/space-aim.ts";
import { useEditorValue } from "../app/use-editor-value.ts";
import { isTyping } from "../commands/use-command-line.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import type {
  Axis,
  SpaceCursor,
  SpaceEvent,
  SpaceGuide,
  SpaceView,
} from "../editor/space/space-types.ts";

type RendererRef = RefObject<Renderer3d | undefined>;

/** A press that moved more than this (px) was an orbit, a pan or a drag, not a click. */
const CLICK_SLOP = 4;
const PRIMARY = 0;

/** Whether the pointer travelled from its press, so the click must not pick. */
export const dragged = (
  press: { readonly x: number; readonly y: number } | undefined,
  at: { readonly clientX: number; readonly clientY: number },
): boolean =>
  press !== undefined && Math.hypot(at.clientX - press.x, at.clientY - press.y) > CLICK_SLOP;

type Mouse = Pick<MouseEvent, "clientX" | "clientY" | "shiftKey" | "altKey">;

/** The ray under the pointer; what it meets is looked for only if someone asks. */
export const spaceEvent = (renderer: Renderer3d, canvas: Element, mouse: Mouse): SpaceEvent => {
  const box = canvas.getBoundingClientRect();
  const [x, y] = [mouse.clientX - box.left, mouse.clientY - box.top];
  let found: { readonly hit: SpaceEvent["hit"] } | undefined;
  return {
    ray: renderer.ray(x, y),
    get hit() {
      found ??= { hit: renderer.hit(x, y) };
      return found.hit;
    },
    shift: mouse.shiftKey,
    alt: mouse.altKey,
  };
};

type Handlers = Pick<
  React.DOMAttributes<HTMLCanvasElement>,
  | "onPointerDown"
  | "onPointerMove"
  | "onPointerUp"
  | "onPointerCancel"
  | "onPointerLeave"
  | "onClick"
  | "onDoubleClick"
>;

interface Press {
  readonly x: number;
  readonly y: number;
  /** The session took the press: the camera stays and the pointer drags. */
  readonly taken: boolean;
}

interface PointerState {
  press: Press | undefined;
  frame: number;
}

interface Pointer {
  readonly state: PointerState;
  readonly session: EditorSession;
  readonly event: (canvas: Element, mouse: Mouse) => SpaceEvent | undefined;
  readonly hold: (on: boolean) => void;
}

const pressed = (p: Pointer, event: React.PointerEvent<HTMLCanvasElement>): void => {
  const { clientX: x, clientY: y, currentTarget } = event;
  const at = event.button === PRIMARY ? p.event(currentTarget, event) : undefined;
  const taken = at !== undefined && p.session.space.down(at);
  Object.assign(p.state, { press: { x, y, taken } });
  if (!taken) return;
  p.hold(true);
  currentTarget.setPointerCapture(event.pointerId);
};

const moved = (p: Pointer, event: React.PointerEvent<HTMLCanvasElement>): void => {
  const { currentTarget, clientX, clientY, shiftKey, altKey, buttons } = event;
  const { press } = p.state;
  const dragging = buttons !== 0;
  // An orbit or a pan: no ray while the camera turns.
  if (dragging && press?.taken !== true) return;
  if (dragging && !dragged(press, event)) return;
  cancelAnimationFrame(p.state.frame);
  const frame = requestAnimationFrame(() => {
    const at = p.event(currentTarget, { clientX, clientY, shiftKey, altKey });
    if (at !== undefined) p.session.space.move(at, dragging);
  });
  Object.assign(p.state, { frame });
};

const released = (p: Pointer, event: React.PointerEvent<HTMLCanvasElement>): void => {
  const { press, frame } = p.state;
  if (press?.taken !== true) return;
  cancelAnimationFrame(frame);
  p.hold(false);
  const at = dragged(press, event) ? p.event(event.currentTarget, event) : undefined;
  if (at !== undefined) p.session.space.drop(at);
};

/** The canvas handlers: press, drag, click, double click and leaving. */
export const useSpacePointer = (
  session: EditorSession,
  renderer: RendererRef,
  walking: boolean,
): Handlers => {
  const state = useRef<PointerState>({ press: undefined, frame: 0 });
  const p: Pointer = {
    state: state.current,
    session,
    event: (canvas, mouse) =>
      renderer.current === undefined ? undefined : spaceEvent(renderer.current, canvas, mouse),
    hold: (on) => {
      renderer.current?.hold(on);
    },
  };
  const at = (event: React.MouseEvent<HTMLCanvasElement>, run: (e: SpaceEvent) => void): void => {
    const found = p.event(event.currentTarget, event);
    if (found !== undefined) run(found);
  };
  return {
    onPointerDown: (event) => {
      pressed(p, event);
    },
    onPointerMove: (event) => {
      if (!walking) moved(p, event);
    },
    onPointerUp: (event) => {
      released(p, event);
    },
    onPointerCancel: () => {
      p.hold(false);
      session.escape();
    },
    onPointerLeave: () => {
      cancelAnimationFrame(state.current.frame);
      session.space.out();
    },
    onClick: (event) => {
      if (!dragged(state.current.press, event)) at(event, session.space.click);
    },
    onDoubleClick: (event) => {
      if (!dragged(state.current.press, event)) at(event, session.space.enter);
    },
  };
};

const ARROWS: Readonly<Record<string, Axis>> = { ArrowRight: "x", ArrowLeft: "y", ArrowUp: "z" };

/** Arrow keys lock a move to an axis; when nothing moves they go on to the navigation. */
export const useAxisKeys = (session: EditorSession): void => {
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      const axis = ARROWS[event.key];
      if (axis === undefined || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
      if (!session.space.lock(axis)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", listener, { capture: true });
    return () => {
      window.removeEventListener("keydown", listener, { capture: true });
    };
  }, [session]);
};

/** SketchUp's colours, which the arrow keys follow: red X, green Y, blue Z. */
const AXIS_COLORS: Readonly<Record<Axis, number>> = { x: 0xc0392b, y: 0x2e8b57, z: 0x2f6fb5 };
const GUIDE_COLOR = 0x6b7473;

const guideLine = ({ a, b, axis }: SpaceGuide): OverlayLine => ({
  a,
  b,
  color: axis === undefined ? GUIDE_COLOR : AXIS_COLORS[axis],
});

/** What is outlined: the element under the cursor, or a whole block (hovered or picked). */
const outlined = (solids: readonly Solid[], { hover, blocks }: SpaceView): readonly Solid[] => {
  if (hover === undefined && blocks.picked === undefined) return [];
  const isHovered = (s: Solid): boolean =>
    hover !== undefined &&
    s.level === hover.level &&
    (hover.id === undefined || s.source === hover.id);
  const isPicked = (s: Solid): boolean => blocks.picked !== undefined && s.level === blocks.picked;
  return solids.filter((s) => s.skin !== true && (isHovered(s) || isPicked(s)));
};

export interface SpaceShown {
  readonly solids: readonly Solid[];
  readonly filter: SolidFilter;
  readonly version: number;
}

/** The guide, the light's cone and what is held, as lines and points. */
const marksOf = ({ ghost, guide, grips, aim }: SpaceView): Pick<Overlay3d, "lines" | "grips"> => ({
  lines: [
    ...(guide === undefined ? [] : [guideLine(guide)]),
    ...(aim === undefined ? [] : coneLines(aim)),
  ],
  grips: [...(ghost === undefined ? grips : []), ...(aim === undefined ? [] : [tipOf(aim)])],
});

const showsSomething = ({ plane, hover, ghost, lines, grips }: Overlay3d): boolean =>
  plane !== undefined || [hover, ghost, lines, grips].some((part) => (part?.length ?? 0) > 0);

/** Draws the session's hover, preview, guide and grips over the model. */
export const useSpaceOverlay = (
  session: EditorSession,
  renderer: RendererRef,
  { solids, filter, version }: SpaceShown,
): SpaceView => {
  const space = useEditorValue(session, (s) => s.space, session.state().space);
  const { hover, ghost, guide, grips, blocks, aim } = space;
  const { picked } = blocks;
  const drawn = useRef(false);
  const { settings, bounds, cutSelected } = useEditorValue(
    session,
    (s) => s.view3d,
    session.state().view3d,
  );
  const plane = useMemo(() => {
    const { cut } = settings;
    if (cut === undefined || cut.visible === false || bounds === undefined) return undefined;
    return cutWidget(cut, bounds, cutSelected);
  }, [settings.cut, bounds, cutSelected]);
  useEffect(() => {
    const overlay: Overlay3d = {
      ...marksOf(space),
      plane,
      hover: outlined(solids, space),
      ghost: ghost === undefined ? [] : session.space.ghostSolids(filter),
    };
    const some = showsSomething(overlay);
    if (!some && !drawn.current) return;
    drawn.current = some;
    renderer.current?.overlay(overlay);
  }, [session, renderer, solids, filter, version, hover, ghost, guide, grips, picked, plane, aim]);
  return space;
};

/** A bucket pouring the material's colour; its tip is the hotspot. */
const bucketCursor = ([r, g, b]: readonly [number, number, number]): string => {
  const [red, green, blue] = [r, g, b].map((v) => String(Math.round(v * 255)));
  const fill = `rgb(${red ?? "0"},${green ?? "0"},${blue ?? "0"})`;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
    '<g stroke="#1f2726" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
    `<path d="M8 13 18 4l10 10-10 9z" fill="#fff"/><path d="M8 13h19l-9 10z" fill="${fill}"/>` +
    `<path d="M8 13c-4 2-6 6-5 13 4-3 5-7 5-13z" fill="${fill}"/>` +
    '<path d="M14 8c-1-4 3-7 6-4" fill="none"/></g></svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 26, crosshair`;
};

const cursorOf = (cursor: SpaceCursor, model: Model, material: string): string => {
  if (cursor !== "bucket") return cursor;
  const finish = finishMaterial(material, model.project);
  return finish === undefined ? "not-allowed" : bucketCursor(finish.color);
};

/** The canvas cursor: grab to orbit, move over what a drag takes, a cross, the bucket. */
export const useSpaceCursor = (
  session: EditorSession,
  canvas: RefObject<HTMLCanvasElement | null>,
  { cursor, version }: { readonly cursor: SpaceCursor; readonly version: number },
): void => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const { material } = useEditorValue(session, (s) => s.defaults, session.state().defaults);
  const css = useMemo(() => cursorOf(cursor, model, material), [cursor, model, material]);
  useEffect(() => {
    canvas.current?.style.setProperty("cursor", css);
  }, [canvas, css, version]);
};
