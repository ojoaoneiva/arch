/**
 * The 3D view of the model (M2.7): solids derived from the model, drawn by render3d. The pointer
 * edits through the session (use-space.ts, M10.6); the small cube of views jumps to standard views and turns with the camera (M5B.19).
 * The Realista style draws in the live realistic view (M7.3); the others in the working view.
 * Without WebGL the editor keeps working and the failure goes to the local log.
 */
import {
  BIM_SOLIDS,
  createSolidRegistry,
  deriveSolids,
  explodedLinks,
  figureCards,
  inkOfView,
  type FigureCard,
} from "@grafita/views";
import {
  boundsOf,
  cutPlaneOf,
  styleLook,
  type Bounds,
  type CameraPose,
  type Quality,
  type Renderer3d,
} from "@grafita/render3d";
import type { ElementId, Model, MonochromeInk, View } from "@grafita/core";
import { useEffect, useMemo, useRef, type JSX } from "react";
import { useEditorValue } from "../app/use-editor-value.ts";
import {
  linksShown,
  passableOf,
  shownFilter,
  sunVector,
  type View3dSettings,
} from "../editor/bim/view3d-options.ts";
import { fadedOutside } from "../editor/space/blocks.ts";
import type { SpaceView } from "../editor/space/space-types.ts";
import { useAxisKeys, useSpaceCursor, useSpaceOverlay, useSpacePointer } from "./use-space.ts";
import type { WalkSettings } from "../layout/walk-panel.tsx";
import { usePhotoreal, type PhotorealJob } from "./use-photoreal.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { ViewCube } from "../layout/view-cube.tsx";
import { useLiveScene } from "./use-live-scene.ts";
import { useRenderer3d } from "./use-renderer3d.ts";
import { isDoubleClick } from "./use-canvas-pointer.ts";

const NO_SELECTION: ReadonlySet<ElementId> = new Set();
const SOLIDS = createSolidRegistry(BIM_SOLIDS);
export interface View3dCanvasProps {
  readonly session: EditorSession;
  readonly settings: View3dSettings;
  /** The saved view that is open, whose own colour Monocromático takes (M10.28). */
  readonly view?: View | undefined;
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
  /** How much the live realistic view asks of the machine (M7.10). */
  readonly quality?: Quality | undefined;
  /** Raised by one to look at the model in isometric (M10.20). */
  readonly isometric?: number | undefined;
}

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

/** The orbit's own middle button: a double middle click frames everything. */
const useMiddleClick = (renderer: React.RefObject<Renderer3d | undefined>) => {
  const last = useRef<number | undefined>(undefined);
  return (event: React.PointerEvent<HTMLCanvasElement>): void => {
    if (event.button !== 1) return;
    event.preventDefault();
    const double = isDoubleClick(last.current, event.timeStamp);
    last.current = double ? undefined : event.timeStamp;
    if (double) renderer.current?.frame();
  };
};

/** Puts the navigation mode and the walk's settings on the renderer whenever they change. */
const useWalk = (
  renderer: React.RefObject<Renderer3d | undefined>,
  model: Parameters<typeof passableOf>[0],
  walk: WalkSettings | undefined,
  version: number,
): void => {
  const passable = useMemo(() => passableOf(model), [model]);
  useEffect(() => {
    if (walk === undefined) return;
    renderer.current?.walk({ height: walk.height, fly: walk.fly }, passable);
    renderer.current?.navigate(walk.mode);
  }, [renderer, walk, passable, version]);
};

/** Hands the solids, settings, selection and cut to the renderer whenever one changes. */
const useScene = (
  renderer: React.RefObject<Renderer3d | undefined>,
  solids: ReturnType<typeof deriveSolids>,
  {
    settings,
    model,
    ink,
    cards,
    selection,
    version,
  }: {
    ink: MonochromeInk;
    cards: readonly FigureCard[] | undefined;
    settings: View3dSettings;
    model: Model;
    selection: ReadonlySet<ElementId>;
    version: number;
  },
): void => {
  useEffect(() => {
    renderer.current?.update(solids, {
      style: settings.style,
      ink,
      cards,
      links: linksShown(settings) ? explodedLinks(solids) : undefined,
      projection: settings.projection,
      sun: sunVector(model, settings),
      north: model.project.north ?? 0,
    });
    renderer.current?.select(selection);
    renderer.current?.cut(settings.cut === undefined ? undefined : cutPlaneOf(settings.cut));
  }, [renderer, solids, settings, model, ink, cards, selection, version]);
};

/** The style drawn: while the bucket is on, one that shows the finishes (M10.11). */
const styleShown = (style: View3dSettings["style"], painting: boolean): View3dSettings["style"] =>
  painting && !styleLook(style).finishes ? "shaded" : style;

/** What the view shows: the solids, the same ones with the rest of the block faint. */
const useShown = (session: EditorSession, settings: View3dSettings) => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const phases = useEditorValue(session, (s) => s.phases, undefined);
  const blocks = useEditorValue(session, (s) => s.space.blocks, session.state().space.blocks);
  const { level, explode } = settings;
  const filter = useMemo(
    () => shownFilter(model, { level, explode }, phases),
    [model, level, explode, phases],
  );
  const isolated = filter.open === true ? level : undefined;
  useEffect(() => {
    session.space.setScene({ isolated, explode: filter.explode });
  }, [session, isolated, filter]);
  const whole = useMemo(() => deriveSolids(model, SOLIDS, filter), [model, filter]);
  const { level: entered, group } = blocks;
  const solids = useMemo(
    () => fadedOutside(whole, model, { level: entered, group }),
    [whole, model, entered, group],
  );
  // The library's models have no faint look: inside a block only its own are placed.
  const near = useMemo(
    () => (entered === undefined ? filter : { ...filter, levels: new Set([entered]) }),
    [filter, entered],
  );
  return { model, filter, near, whole, solids };
};

/** Raised by one to look at the model in isometric, once the solids are in (M10.20). */
const useIsometric = (renderer: React.RefObject<Renderer3d | undefined>, asked: number): void => {
  const taken = useRef(asked);
  useEffect(() => {
    if (asked === taken.current) return;
    taken.current = asked;
    renderer.current?.showPreset("iso");
  }, [renderer, asked]);
};

/** Plants and people as flat drawings, in the styles that draw them (M10.26, M10.27). */
const useCards = (
  { model, near }: Pick<ReturnType<typeof useShown>, "model" | "near">,
  style: View3dSettings["style"],
  view: View | undefined,
): readonly FigureCard[] | undefined => {
  const drawn = styleLook(style).tones !== undefined;
  const people = view?.people ?? true;
  return useMemo(
    () => (drawn ? figureCards(model, { ...near, people, view: view?.id }) : undefined),
    [model, near, drawn, people, view?.id],
  );
};

/** The dimension being dragged, beside the pointer. */
const Readout = ({
  text,
  at,
}: {
  text: string | undefined;
  at: React.RefObject<HTMLOutputElement | null>;
}) => (
  <output className="app-view3d-readout" hidden={text === undefined} ref={at}>
    {text}
  </output>
);

/** Puts a label beside the pointer. CSSOM, not a style attribute: allowed by the CSP. */
const follow = (label: HTMLElement | null, event: React.PointerEvent<HTMLElement>): void => {
  const box = event.currentTarget.getBoundingClientRect();
  const [x, y] = [event.clientX - box.left + 16, event.clientY - box.top + 18];
  label?.style.setProperty("translate", `${String(x)}px ${String(y)}px`);
};

/** Hands the model, the editing marks, the live scene, the renders and the walk to the engine. */
const useSceneOn = (
  renderer: React.RefObject<Renderer3d | undefined>,
  props: View3dCanvasProps,
  { shown, version }: { readonly shown: ReturnType<typeof useShown>; readonly version: number },
): SpaceView => {
  const { session, settings, onBounds, quality = "auto" } = props;
  const { model, filter, near, whole, solids } = shown;
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const space = useSpaceOverlay(session, renderer, { solids, filter, version });
  const painting = space.cursor === "bucket";
  const style = styleShown(settings.style, painting);
  const drawn = useMemo(() => ({ ...settings, style }), [settings, style]);
  useScene(renderer, solids, {
    settings: drawn,
    model,
    cards: useCards(shown, style, props.view),
    ink: inkOfView(model, props.view),
    // The selection's tint would change the colour being painted.
    selection: painting ? NO_SELECTION : selection,
    version,
  });
  useIsometric(renderer, props.isometric ?? 0);
  useLiveScene(renderer, { model, settings, filter: near, quality, version });
  usePhotoreal(renderer, { solids: whole, settings, model, filter }, props.photoreal);
  useWalk(renderer, model, props.walk, version);
  useEffect(() => {
    onBounds?.(boundsOf(whole));
  }, [whole, onBounds]);
  return space;
};

export const View3dCanvas = (props: View3dCanvasProps): JSX.Element => {
  const { session, settings, onRendererError, photo = 0, onPhoto } = props;
  const t = useTranslate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const events = { onError: onRendererError, onWalkMode: props.onWalkMode };
  const wanted = settings.style === "realistic" ? "live" : "work";
  const { renderer, version, engine } = useRenderer3d(canvas, cube, events, wanted);
  usePhoto(renderer, photo, onPhoto);
  useCamera(renderer, props);
  const shown = useShown(session, settings);
  const space = useSceneOn(renderer, props, { shown, version });
  const pointer = useSpacePointer(session, renderer, props.walk?.mode === "walk");
  const middle = useMiddleClick(renderer);
  useAxisKeys(session);
  useSpaceCursor(session, canvas, { cursor: space.cursor, version });
  return (
    <div
      className="app-view3d"
      onPointerMove={(event) => {
        follow(readout.current, event);
      }}
    >
      <canvas
        aria-label={t("view3d.label")}
        className="app-view3d-canvas"
        data-view-engine={engine}
        data-solids={shown.solids.length}
        {...pointer}
        onPointerDown={(event) => {
          middle(event);
          pointer.onPointerDown?.(event);
        }}
        key={engine}
        ref={canvas}
        role="img"
      />
      <Readout at={readout} text={space.readout} />
      <ViewCube
        turnRef={cube}
        onPreset={(preset) => {
          renderer.current?.showPreset(preset);
        }}
      />
    </div>
  );
};
