/**
 * The 3D view of the model (M2.7): solids derived from the model, drawn by render3d. A click
 * selects the element under the cursor; the small cube of views jumps to standard views and turns with the camera (M5B.19).
 * Without WebGL the editor keeps working and the failure goes to the local log.
 */
import { BIM_SOLIDS, createSolidRegistry, deriveSolids } from "@grafita/views";
import {
  boundsOf,
  createRenderer3d,
  cutPlaneOf,
  type Bounds,
  type CameraPose,
  type Renderer3d,
} from "@grafita/render3d";
import type { ElementId, Model, Phase } from "@grafita/core";
import { useEffect, useMemo, useRef, type JSX } from "react";
import { useEditorValue } from "../app/use-editor-value.ts";
import { passableOf, sunVector, type View3dSettings } from "../editor/bim/view3d-options.ts";
import type { WalkSettings } from "../layout/walk-panel.tsx";
import { usePhotoreal, type PhotorealJob } from "./use-photoreal.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { cubeTransform, ViewCube } from "../layout/view-cube.tsx";
import { isDoubleClick } from "./use-canvas-pointer.ts";

const SOLIDS = createSolidRegistry(BIM_SOLIDS);
/** A press that moved more than this (px) was an orbit or a pan, not a click. */
const CLICK_SLOP = 4;

/** Whether the pointer travelled from its press, so the click must not pick. */
export const dragged = (
  press: { readonly x: number; readonly y: number } | undefined,
  at: { readonly clientX: number; readonly clientY: number },
): boolean =>
  press !== undefined && Math.hypot(at.clientX - press.x, at.clientY - press.y) > CLICK_SLOP;

/**
 * The selection after a click in 3D (M5C.3): the element hit alone, or nothing on empty space;
 * with Shift the element joins the selection, or leaves it if it was there, and empty space
 * keeps the selection as it is.
 */
export const clickSelection = (
  current: ReadonlySet<ElementId>,
  hit: ElementId | undefined,
  additive: boolean,
): readonly ElementId[] => {
  if (!additive) return hit === undefined ? [] : [hit];
  if (hit === undefined) return [...current];
  return current.has(hit) ? [...current].filter((id) => id !== hit) : [...current, hit];
};

export interface View3dCanvasProps {
  readonly session: EditorSession;
  readonly settings: View3dSettings;
  readonly onRendererError: (message: string) => void;
  /** Raised by one to take a photo of the view (M5B.19), handed to `onPhoto`. */
  readonly photo?: number;
  readonly onPhoto?: ((png: Uint8Array) => void) | undefined;
  /** A saved view's camera (M5B.3), put back whenever it changes. */
  readonly pose?: CameraPose | undefined;
  /** Raised by one to read the camera, handed to `onCapture` (the Câmera button). */
  readonly capture?: number;
  readonly onCapture?: ((pose: CameraPose) => void) | undefined;
  /** The model's extent whenever the solids change, for the cut plane's range (M5C.6). */
  readonly onBounds?: ((bounds: Bounds | undefined) => void) | undefined;
  /** A photorealistic render to run (M5C.7). */
  readonly photoreal?: PhotorealJob | undefined;
  /** Orbit or walk (M7.2), and the walk's eye height and free flight. */
  readonly walk?: WalkSettings | undefined;
  /** The navigation left the walk by itself (Esc). */
  readonly onWalkMode?: ((mode: WalkSettings["mode"]) => void) | undefined;
}

interface RendererEvents {
  readonly onError: (message: string) => void;
  readonly onWalkMode?: ((mode: WalkSettings["mode"]) => void) | undefined;
}

const useRenderer3d = (
  canvas: React.RefObject<HTMLCanvasElement | null>,
  cube: React.RefObject<HTMLDivElement | null>,
  events: RendererEvents,
): React.RefObject<Renderer3d | undefined> => {
  const renderer = useRef<Renderer3d | undefined>(undefined);
  const latest = useRef(events);
  latest.current = events;
  useEffect(() => {
    const element = canvas.current;
    if (element === null) return undefined;
    try {
      renderer.current = createRenderer3d(
        element,
        (matrix) => {
          // CSSOM, not a style attribute: allowed by the CSP (no inline styles in markup).
          cube.current?.style.setProperty("transform", cubeTransform(matrix));
        },
        (navigation) => {
          latest.current.onWalkMode?.(navigation.mode);
        },
      );
    } catch (error) {
      latest.current.onError(error instanceof Error ? error.message : "webgl unavailable");
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined)
        renderer.current?.resize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [canvas, cube]);
  return renderer;
};

/** Takes a photo whenever `photo` goes up (not on the first render). */
const usePhoto = (
  renderer: React.RefObject<Renderer3d | undefined>,
  photo: number,
  onPhoto: ((png: Uint8Array) => void) | undefined,
): void => {
  const taken = useRef(photo);
  useEffect(() => {
    if (photo === taken.current) return;
    taken.current = photo;
    const png = renderer.current?.photo();
    if (png !== undefined) onPhoto?.(png);
  }, [renderer, photo, onPhoto]);
};

/** Reads the camera whenever `capture` goes up, and puts a saved pose back when it changes. */
const useCamera = (
  renderer: React.RefObject<Renderer3d | undefined>,
  { pose, capture = 0, onCapture }: Pick<View3dCanvasProps, "pose" | "capture" | "onCapture">,
): void => {
  const taken = useRef(capture);
  useEffect(() => {
    if (capture === taken.current) return;
    taken.current = capture;
    const now = renderer.current?.camera();
    if (now !== undefined) onCapture?.(now);
  }, [renderer, capture, onCapture]);
  useEffect(() => {
    if (pose !== undefined) renderer.current?.setCamera(pose);
  }, [renderer, pose]);
};

type CanvasHandlers = Pick<React.DOMAttributes<HTMLCanvasElement>, "onPointerDown" | "onClick">;

/** A click picks (unless the press dragged the camera); a double middle click frames all. */
const useCanvasClicks = (
  session: EditorSession,
  renderer: React.RefObject<Renderer3d | undefined>,
): CanvasHandlers => {
  const press = useRef<{ x: number; y: number } | undefined>(undefined);
  const lastMiddle = useRef<number | undefined>(undefined);
  return {
    onPointerDown: (event) => {
      press.current = { x: event.clientX, y: event.clientY };
      if (event.button !== 1) return;
      event.preventDefault();
      const double = isDoubleClick(lastMiddle.current, event.timeStamp);
      lastMiddle.current = double ? undefined : event.timeStamp;
      if (double) renderer.current?.frame();
    },
    onClick: (event) => {
      if (dragged(press.current, event)) return;
      const box = event.currentTarget.getBoundingClientRect();
      const id = renderer.current?.pick(event.clientX - box.left, event.clientY - box.top);
      session.select(clickSelection(session.state().selection, id, event.shiftKey));
    },
  };
};

/** Puts the navigation mode and the walk's settings on the renderer whenever they change. */
const useWalk = (
  renderer: React.RefObject<Renderer3d | undefined>,
  model: Parameters<typeof passableOf>[0],
  walk: WalkSettings | undefined,
): void => {
  const passable = useMemo(() => passableOf(model), [model]);
  useEffect(() => {
    if (walk === undefined) return;
    renderer.current?.walk({ height: walk.height, fly: walk.fly }, passable);
    renderer.current?.navigate(walk.mode);
  }, [renderer, walk, passable]);
};

/** Hands the solids, settings, selection and cut to the renderer whenever one changes. */
const useScene = (
  renderer: React.RefObject<Renderer3d | undefined>,
  solids: ReturnType<typeof deriveSolids>,
  {
    settings,
    model,
    selection,
  }: { settings: View3dSettings; model: Model; selection: ReadonlySet<ElementId> },
): void => {
  useEffect(() => {
    renderer.current?.update(solids, {
      style: settings.style,
      projection: settings.projection,
      sun: sunVector(model, settings),
      north: model.project.north ?? 0,
    });
    renderer.current?.select(selection);
    renderer.current?.cut(settings.cut === undefined ? undefined : cutPlaneOf(settings.cut));
  }, [renderer, solids, settings, model, selection]);
};

const useSolids = (
  model: Parameters<typeof deriveSolids>[0],
  phases: ReadonlySet<Phase> | undefined,
  explode: number | undefined,
) => useMemo(() => deriveSolids(model, SOLIDS, { phases, explode }), [model, phases, explode]);

export const View3dCanvas = (props: View3dCanvasProps): JSX.Element => {
  const { session, settings, onRendererError, photo = 0, onPhoto } = props;
  const t = useTranslate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const renderer = useRenderer3d(canvas, cube, {
    onError: onRendererError,
    onWalkMode: props.onWalkMode,
  });
  usePhoto(renderer, photo, onPhoto);
  useCamera(renderer, props);
  const clicks = useCanvasClicks(session, renderer);
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const phases = useEditorValue(session, (s) => s.phases, undefined);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const solids = useSolids(model, phases, settings.explode);
  useScene(renderer, solids, { settings, model, selection });
  usePhotoreal(renderer, { solids, settings, model, phases }, props.photoreal);
  useWalk(renderer, model, props.walk);
  const { onBounds } = props;
  useEffect(() => {
    onBounds?.(boundsOf(solids));
  }, [solids, onBounds]);
  return (
    <div className="app-view3d">
      <canvas
        aria-label={t("view3d.label")}
        className="app-view3d-canvas"
        data-solids={solids.length}
        {...clicks}
        ref={canvas}
        role="img"
      />
      <ViewCube
        turnRef={cube}
        onPreset={(preset) => {
          renderer.current?.showPreset(preset);
        }}
      />
    </div>
  );
};
