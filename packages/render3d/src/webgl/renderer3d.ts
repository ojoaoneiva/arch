/// <reference lib="dom" />
/**
 * The 3D view (M2.7): Three.js glue around derived solids. Perspective or axonometric
 * (orthographic) projection, the styles of scene/styles.ts, a sun with shadows, standard
 * views and picking. The camera is interface state, never model data (rule 1); saved views come
 * with M3.
 */
import { Group, type Plane } from "three";
import type { CutPlane } from "../scene/cut-plane.ts";
import { planeOf, showCutAndSelection, type CutScene } from "./cut-view.ts";
import type { ElementId, MonochromeInk, Vec3 } from "@grafita/core";
import type { FigureCard, Solid } from "@grafita/views";
import { boundsOf, presetDirection, sphereOf, type ViewPreset } from "../scene/camera-math.ts";
import { buildSceneObjects, disposeSceneObjects } from "../scene/scene-objects.ts";
import { cubeMatrix, type TurnListener as CubeTurnListener } from "../scene/cube-turn.ts";
import { evenEdges, styleLook, type Style3d, type StyleLook } from "../scene/styles.ts";
import { applyLook, placeKey, setKey, sunFor } from "./style-stage.ts";
import { applySelection } from "../scene/selection-look.ts";
import { hitAt, photoOf, rayAt } from "./pick.ts";
import type { Hit3d, Ray3d } from "../scene/hit.ts";
import { clearOverlay, fillOverlay, fitGrips, type Overlay3d } from "../scene/overlay-objects.ts";
import { clearCaps, CUT_COLOR } from "./cut-caps.ts";
import { redrawing } from "./redrawing.ts";
import { recolourScene, setTones } from "./tone-stage.ts";
import { fillLinks, type Segment3 } from "../scene/link-lines.ts";
import { createStage, type Stage } from "./stage.ts";
import type { NavigationMode, NavigationState, Navigator, WalkOptions } from "./navigator.ts";
import { gliding, poseOf, setPose, stageNavigator, viewDirection } from "./stage-navigation.ts";
import {
  cameraFor,
  setLens,
  fitDepth,
  fitOrtho,
  framedSolids,
  look,
  placeSun,
  type Framing,
  type Projection,
} from "./camera-fit.ts";

export type { Projection } from "./camera-fit.ts";
/** Called after every frame with the view cube's CSS matrix (M5B.19). */
export type { TurnListener as CubeTurnListener } from "../scene/cube-turn.ts";
export type { NavigationMode, NavigationState, WalkOptions } from "./navigator.ts";

export interface View3dOptions {
  readonly style: Style3d;
  /** Plants and people for the styles that draw them flat; keep the array while unchanged. */
  readonly cards?: readonly FigureCard[] | undefined;
  /** Lines joining the exploded levels, in the style's own line colour (M10.28). */
  readonly links?: readonly Segment3[] | undefined;
  /** The colour of the Monocromático style (M10.28). */
  readonly ink?: MonochromeInk | undefined;
  readonly projection: Projection;
  /** Vertical angle of view in degrees; the usual one when absent (M10.16). */
  readonly lens?: number | undefined;
  /** Unit vector towards the sun; undefined for no sun (soft light only). */
  readonly sun: Vec3 | undefined;
  readonly north: number;
}

export interface Renderer3d {
  /** Keep the same `solids` array while unchanged: the scene is rebuilt only when it changes. */
  readonly update: (solids: readonly Solid[], options: View3dOptions) => void;
  readonly resize: (width: number, height: number) => void;
  readonly showPreset: (preset: ViewPreset) => void;
  /** Frames the whole model from where the camera looks now (zoom extents). */
  readonly frame: () => void;
  /** What a click at the point (CSS pixels) meets, and the ray through it (M10.6). */
  readonly hit: (x: number, y: number) => Hit3d | undefined;
  readonly ray: (x: number, y: number) => Ray3d;
  /** Draws hover, previews, guides and grips over the model; an empty one clears them. */
  readonly overlay: (overlay: Overlay3d) => void;
  /** While something is dragged, the left button does not turn the camera. */
  readonly hold: (on: boolean) => void;
  /** Puts the cut plane (M5C.6) on the view, or takes it away; kept across rebuilds. */
  readonly cut: (cut: CutPlane | undefined) => void;
  /** Tints the selected elements (M5C.3); kept across rebuilds of the scene. */
  readonly select: (ids: ReadonlySet<ElementId>) => void;
  /** The view as PNG bytes, drawn again first (the drawing buffer is not kept between frames). */
  readonly photo: () => Uint8Array;
  /** Where the camera stands and looks (M5B.3), to save the view. */
  readonly camera: () => CameraPose;
  /** Puts the camera back where a saved view had it; the model is no longer framed over it. */
  readonly setCamera: (pose: CameraPose) => void;
  /** Orbit or walk (M7.2); walking collides with the solids, except the `passable` elements'. */
  readonly navigate: (mode: NavigationMode) => void;
  readonly walk: (options: WalkOptions, passable: ReadonlySet<ElementId>) => void;
  readonly dispose: () => void;
}

export interface CameraPose {
  readonly eye: Vec3;
  readonly target: Vec3;
}

interface State extends Framing {
  objects: Group;
  solids: readonly Solid[] | undefined;
  cards: View3dOptions["cards"];
  style: Style3d | undefined;
  look: StyleLook | undefined;
  /** The lowest height of what is shown (the foot in Branco). */
  bottom: number;
  north: number;
  framed: boolean;
  selection: ReadonlySet<ElementId>;
  /** The cut plane (M5C.6) and the cut faces it fills. */
  plane: Plane | undefined;
  caps: Group;
  /** The lines between exploded levels (M10.28). */
  readonly links: Group;
  /** Hover, previews and grips (M10.6). */
  readonly overlay: Group;
}

/** New scene objects when the solids or the style changed. */
const rebuilt = (
  state: State,
  solids: readonly Solid[],
  { style, ink, cards }: View3dOptions,
): Group | undefined =>
  solids === state.solids && style === state.style && cards === state.cards
    ? undefined
    : buildSceneObjects(solids, style, { ink, cards });

const resizeTo = (stage: Stage, state: State, width: number, height: number): void => {
  Object.assign(state, { width: Math.max(1, width), height: Math.max(1, height) });
  stage.renderer.setPixelRatio(globalThis.devicePixelRatio);
  stage.renderer.setSize(state.width, state.height, false);
  const ratio = stage.renderer.getPixelRatio();
  stage.edges.resize(Math.round(state.width * ratio), Math.round(state.height * ratio));
  Object.assign(stage.perspective, { aspect: state.width / state.height });
  stage.perspective.updateProjectionMatrix();
  fitOrtho(stage, state);
};

const initialState = (stage: Stage): State => ({
  camera: stage.perspective,
  objects: new Group(),
  solids: undefined,
  cards: undefined,
  style: undefined,
  look: undefined,
  bottom: 0,
  sphere: sphereOf(undefined),
  north: 0,
  width: 1,
  height: 1,
  framed: false,
  selection: new Set(),
  plane: undefined,
  caps: Object.assign(new Group(), { name: "cut-caps" }),
  links: new Group(),
  overlay: new Group(),
});

const cutScene = (state: State): CutScene => ({
  objects: state.objects,
  caps: state.caps,
  sphere: state.sphere,
  cap: state.look?.cap ?? CUT_COLOR,
  ghost: state.style === "grey",
});

/** The grey style's edges while cut: lighter, as the building turns white (Ref3D). */
const CUT_EDGES = evenEdges(0x6f7475, 0.85);

const recut = (state: State): void => {
  showCutAndSelection(cutScene(state), state);
};

interface Built {
  readonly objects: Group;
  readonly solids: readonly Solid[];
  readonly style: Style3d;
}

const replace = (stage: Stage, state: State, built: Built): void => {
  stage.scene.remove(state.objects);
  disposeSceneObjects(state.objects);
  stage.scene.add(built.objects);
  const bounds = boundsOf(framedSolids(built.solids));
  Object.assign(state, { ...built, sphere: sphereOf(bounds), bottom: bounds?.min.z ?? 0 });
  recut(state);
};

const project = (stage: Stage, state: State, projection: Projection): void => {
  const camera = cameraFor(stage, state, projection);
  if (camera === state.camera) return;
  Object.assign(state, { camera });
  Object.assign(stage.controls, { object: camera });
  fitOrtho(stage, state);
  stage.controls.update();
};

/** The first model with solids is framed from the iso corner; whether it is framed now. */
const framedOnce = (stage: Stage, state: State, solids: number): boolean => {
  if (state.framed || solids === 0) return state.framed;
  look(stage, state, presetDirection("iso", state.north));
  return true;
};

const disposeAll = (stage: Stage, state: State): void => {
  stage.controls.dispose();
  stage.edges.dispose();
  disposeSceneObjects(state.objects);
  clearCaps(state.caps);
  clearOverlay(state.overlay);
  fillLinks(state.links, []);
  stage.renderer.dispose();
};

const updateScene = (
  stage: Stage,
  state: State,
  solids: readonly Solid[],
  options: View3dOptions,
): void => {
  const styled = styleLook(options.style, options.ink);
  const objects = rebuilt(state, solids, options);
  const inked = objects === undefined && styled !== state.look;
  Object.assign(state, { look: styled });
  if (objects !== undefined) {
    if (options.style !== state.style) applyLook(stage, styled);
    replace(stage, state, { objects, solids, style: options.style });
  }
  if (inked) {
    recolourScene(state.objects, styled);
    recut(state);
  }
  Object.assign(state, { north: options.north, cards: options.cards });
  project(stage, state, options.projection);
  setLens(stage, options.lens);
  const sun = sunFor(styled, options.sun);
  setKey(stage, styled.light, sun !== undefined);
  placeSun(stage, state, sun);
  fillLinks(state.links, options.links ?? [], styled.edges?.crease.color);
  setTones(state.objects, styled, { sun, bottom: state.bottom });
  Object.assign(state, { framed: framedOnce(stage, state, solids.length) });
};

const drawFrame = (stage: Stage, state: State, onTurn: CubeTurnListener | undefined): void => {
  fitDepth(stage, state);
  placeKey(stage, state.camera);
  fitGrips(state.overlay, state.camera, state.height);
  const look = state.look?.edges;
  const edges = look !== undefined && cutScene(state).ghost && state.plane ? CUT_EDGES : look;
  const planes = state.plane === undefined ? null : [state.plane];
  if (edges === undefined) stage.renderer.render(stage.scene, state.camera);
  else
    stage.edges.render(
      [state.objects, state.caps, state.links, state.overlay],
      state.camera,
      edges,
      planes,
    );
  onTurn?.(cubeMatrix(state.camera.position, stage.controls.target, state.north));
};

type Moves = Pick<Renderer3d, "showPreset" | "frame" | "navigate" | "walk">;

/** The camera moves that go through the navigator (M7.2): gliding presets, framing, walking. */
const movesOf = (stage: Stage, state: State, navigator: Navigator): Moves => {
  let passable: ReadonlySet<ElementId> = new Set();
  const glide = (change: () => void): void => {
    gliding(stage, state, navigator, change);
  };
  return {
    showPreset: (preset: ViewPreset) => {
      glide(() => {
        look(stage, state, presetDirection(preset, state.north));
      });
    },
    frame: () => {
      glide(() => {
        look(stage, state, viewDirection(stage, state));
      });
    },
    navigate: (mode) => {
      navigator.setSolids(state.solids ?? [], passable);
      navigator.setMode(mode);
    },
    walk: (options, through) => {
      passable = through;
      navigator.setSolids(state.solids ?? [], passable);
      navigator.setWalk(options);
    },
  };
};

type Pointer = Pick<Renderer3d, "hit" | "ray" | "overlay" | "hold">;

/** What the editing on the 3D view asks of the renderer (M10.6). */
const pointerOf = (stage: Stage, state: State, draw: () => void): Pointer => ({
  hit: (x, y) => hitAt(state, x, y, state.plane),
  ray: (x, y) => rayAt(state, x, y),
  overlay: (overlay) => {
    fillOverlay(state.overlay, overlay);
    draw();
  },
  hold: (on) => {
    Object.assign(stage.controls, { enableRotate: !on });
  },
});

export const createRenderer3d = (
  canvas: HTMLCanvasElement,
  onTurn?: CubeTurnListener,
  onNavigation?: (state: NavigationState) => void,
): Renderer3d => {
  const stage = createStage(canvas);
  const state = initialState(stage);
  stage.scene.add(state.caps, state.links, state.overlay);
  const draw = (): void => {
    drawFrame(stage, state, onTurn);
  };
  stage.controls.addEventListener("change", draw);
  const redraw = redrawing(draw);
  const navigator = stageNavigator(stage, state, onNavigation);
  const moves = movesOf(stage, state, navigator);
  return {
    ...moves,
    update: redraw((solids: readonly Solid[], options: View3dOptions) => {
      updateScene(stage, state, solids, options);
    }),
    resize: redraw((width: number, height: number) => {
      resizeTo(stage, state, width, height);
    }),
    ...pointerOf(stage, state, draw),
    cut: redraw((cut: CutPlane | undefined) => {
      state.plane = planeOf(cut);
      recut(state);
    }),
    select: redraw((ids: ReadonlySet<ElementId>) => {
      state.selection = ids;
      applySelection(state.objects, ids);
    }),
    photo: () => {
      draw();
      return photoOf(stage);
    },
    camera: () => poseOf(stage, state),
    setCamera: redraw((pose: CameraPose) => {
      state.framed = true;
      setPose(stage, state, pose);
    }),
    dispose: () => {
      navigator.dispose();
      disposeAll(stage, state);
    },
  };
};
