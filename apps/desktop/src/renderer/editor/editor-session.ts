/**
 * One open project in the editor: the document (model + history), the active tool, the
 * selection and the derived plan. Interface state only; the model stays in core (rule 1).
 * React reads it through `subscribe`/`state` (useSyncExternalStore).
 *
 * Every pointer position goes through the snap engine first, so tools receive snapped points;
 * typed values become points too (typed-input), so tools never deal with the keyboard.
 */
import type {
  ElementId,
  LayerId,
  LevelId,
  Model,
  Phase,
  ProjectDocument,
  Vec2,
} from "@grafita/core";
import {
  type DrawingPrimitive,
  type SheetLayout,
  type ImagePlacement,
  type SnapKind,
} from "@grafita/views";
import {
  keyboardActions,
  historyActions,
  panelActions,
  type PanelActions,
  type SessionActions,
} from "./session-actions.ts";
import { clipboardActions, type ClipboardActions } from "./clipboard-actions.ts";
import { sheetTones, type DrawingEye, type PlacedTones } from "./drawing-tones.ts";
import type { DrawingInks } from "./drawing-inks.ts";
import { createNotifier } from "./session-notifier.ts";
import { viewActions, type ViewActions } from "./view-actions.ts";
import {
  createDriver,
  createWorkingStore,
  initialWorking,
  isLocked,
  noTool,
  normalizeSelection,
  snapper,
  type SessionSetup,
  type Driver,
  type Working,
  type WorkingStore,
} from "./session-working.ts";
import type { ToolFactory } from "./tools/tool.ts";
import { canvasCursor, hoverOutline, roomOutlines, type CanvasCursor } from "./hover.ts";
import { createSpace, type Space } from "./space/space-session.ts";
import { SPATIAL_TOOLS } from "./space/space-move.ts";
import { existing } from "./space/blocks.ts";
import type { SpaceActions, SpaceView } from "./space/space-types.ts";
import type { BimDefaults } from "./tools/bim/bim-defaults.ts";
import {
  drawable,
  levelOfTarget,
  resolveTarget,
  exchangePrimitives,
  sheetLayouts,
  shownImages,
  shownDrawing,
  type ViewTarget,
} from "./view-target.ts";

export { UNAVAILABLE_HINT } from "./session-working.ts";

/** The open view's style, or each viewport's on a sheet, and what lies under its lines. */
export interface EditorScene extends DrawingInks, DrawingEye {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
  readonly images: readonly ImagePlacement[];
}

export interface EditorState {
  readonly scene: EditorScene;
  readonly hintKey: string;
  readonly snapKind: SnapKind | undefined;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly elementCount: number;
  /** The model as of this state (panels read layers and blocks from it). */
  readonly model: Model;
  readonly currentLayer: LayerId | undefined;
  /** The tool waits for typed text: the workspace shows a text field. */
  readonly textEntry: boolean;
  /** What the text field starts with. */
  readonly textValue: string;
  readonly levelId: LevelId;
  readonly phases: ReadonlySet<Phase> | undefined;
  readonly selection: ReadonlySet<ElementId>;
  readonly defaults: BimDefaults;
  /** What is shown: the level plan, a saved view or a sheet (M3). */
  readonly target: ViewTarget;
  /** Tools may draw on what is shown (the level plan or a plan view). */
  readonly drawable: boolean;
  /** Moves each time a tool finishes an insertion (then Selecionar comes back). */
  readonly finished: number;
  readonly cursor: CanvasCursor;
  /** Hover, previews, grips and entered blocks of the 3D view (M10.6 to M10.11). */
  readonly space: SpaceView;
}

export interface EditorSetup extends SessionSetup {
  readonly tools: ReadonlyMap<string, ToolFactory>;
  readonly defaultTool: string;
}

export interface EditorSession extends SessionActions, ClipboardActions, PanelActions, ViewActions {
  /** Shows a level plan, a saved view or a sheet; the selection is cleared (M3). */
  readonly openView: (target: ViewTarget) => void;
  /** Every sheet laid out on paper, in number order (M3.6). */
  readonly sheetLayouts: () => readonly SheetLayout[];
  /** The pictures under the views of a sheet (M10.23), for the PDF. */
  readonly sheetTones: (layout: SheetLayout) => readonly PlacedTones[];
  /**
   * What is shown as an exchange drawing (DXF): the same view in the technical style, without
   * what a style adds only to be seen (joined cuts, figures, the levels below).
   */
  readonly exchangePrimitives: () => readonly DrawingPrimitive[];
  readonly document: ProjectDocument;
  /** The level the plan shows; imports land on it. */
  readonly levelId: LevelId;
  readonly state: () => EditorState;
  readonly subscribe: (listener: () => void) => () => void;
  /** Activates a tool by command id; undefined returns to the default tool. */
  readonly activateTool: (id: string | undefined) => void;
  /** `additive` (Shift) adds to or removes from the selection instead of replacing it. */
  readonly pointerDown: (point: Vec2, toleranceMm: number, additive?: boolean) => void;
  readonly pointerMove: (point: Vec2, toleranceMm: number) => void;
  /** The primary button released: ends a drag the tool began on the press (M5B.2, M5B.9). */
  readonly pointerUp: (point: Vec2, toleranceMm: number) => void;
  /** Enter with an empty bar: commits what the tool has in progress; false when idle. */
  readonly finish: () => boolean;
  readonly undo: () => void;
  readonly redo: () => void;
  /** The pointer and keys on the 3D view (ADR-068). */
  readonly space: SpaceActions;
}

const stateOf = (document: ProjectDocument, working: Working): EditorState => ({
  scene: {
    primitives: working.primitives,
    images: working.images,
    selected: working.selection,
    preview: previewOf(working),
    inks: working.inks,
    papers: working.papers,
    tones: working.tones,
    vanish: working.vanish,
  },
  hintKey: working.step.hintKey,
  snapKind: working.snapKind,
  canUndo: document.canUndo(),
  canRedo: document.canRedo(),
  elementCount: document.model().elements.size,
  model: document.model(),
  currentLayer: working.currentLayer,
  textEntry: working.step.textEntry === true,
  textValue: working.step.textValue ?? "",
  levelId: working.levelId,
  phases: working.phases,
  selection: working.selection,
  defaults: working.defaults,
  target: resolveTarget(document.model(), working.target),
  drawable: drawable(document.model(), working.target),
  finished: working.finished,
  cursor: canvasCursor(working.toolId),
  space: working.space,
});

/** The tool's rubber band, the snap guides and the outline of what Selecionar would pick. */
const previewOf = (working: Working): readonly DrawingPrimitive[] => {
  const hover = hoverOutline(working.primitives, working.step.hover);
  const rooms = roomOutlines(working.primitives, working.selection);
  // The gesture runs in 3D on a level this plan does not show: nothing of it belongs here.
  if (working.place?.elsewhere === true) return rooms;
  if (working.guides.length + hover.length + rooms.length === 0) return working.step.preview;
  return [...rooms, ...hover, ...working.step.preview, ...working.guides];
};

type Drawn = Pick<
  Working,
  "primitives" | "pickable" | "images" | keyof DrawingInks | keyof DrawingEye
>;

/** The drawn plan, what of it may be picked (locked layers are drawn, not picked) and the images. */
const derived = (
  setup: EditorSetup,
  view: Pick<Working, "levelId" | "phases" | "target" | "separators">,
): Drawn => {
  const model = setup.document.model();
  const shown = shownDrawing(model, view, setup);
  const { primitives } = shown;
  if (!drawable(model, view.target)) return { ...shown, pickable: [], images: [] };
  const pickable = primitives.filter((p) => !isLocked(model, p.source));
  return {
    ...shown,
    pickable: pickable.length === primitives.length ? primitives : pickable,
    images: shownImages(model, view),
  };
};

const openTarget = (model: Model, store: WorkingStore, target: ViewTarget): void => {
  const resolved = resolveTarget(model, target);
  store.set({
    target: resolved,
    levelId: levelOfTarget(model, resolved, store.get().levelId),
    selection: new Set(),
  });
};

/** Tools other than the default one need plan coordinates: none on sections and sheets. */
const activator =
  (setup: EditorSetup, driver: Driver, store: WorkingStore) =>
  (id: string | undefined): void => {
    if (driver.busy()) driver.leaveSequence();
    const free =
      drawable(setup.document.model(), store.get().target) || SPATIAL_TOOLS.has(id ?? "");
    const toolId = free ? (id ?? setup.defaultTool) : setup.defaultTool;
    const factory = setup.tools.get(toolId);
    store.set({ tool: factory === undefined ? noTool : factory(), toolId });
    driver.apply(store.get().tool.start(driver.context()));
  };

const opener =
  (setup: EditorSetup, driver: Driver, store: WorkingStore, after: () => void) =>
  (target: ViewTarget): void => {
    if (driver.busy()) driver.leaveSequence();
    openTarget(setup.document.model(), store, target);
    after();
  };

type Store = ReturnType<typeof createWorkingStore>;

/** The pointer, snapped, handed to the active tool. */
const pointerActions = (
  driver: Driver,
  store: Store,
  { snap, onPlan }: { snap: ReturnType<typeof snapper>; onPlan: () => boolean },
): Pick<EditorSession, "pointerDown" | "pointerMove" | "pointerUp"> => ({
  pointerDown: (point, toleranceMm, additive = false) => {
    if (!onPlan()) return;
    store.set({ additive });
    driver.apply(store.get().tool.pointerDown(driver.context(), snap(point, toleranceMm)));
  },
  pointerMove: (point, toleranceMm) => {
    if (!onPlan()) return;
    driver.apply(store.get().tool.pointerMove(driver.context(), snap(point, toleranceMm)));
  },
  pointerUp: (point, toleranceMm) => {
    if (!onPlan()) return;
    const step = store.get().tool.pointerUp?.(driver.context(), snap(point, toleranceMm));
    if (step !== undefined) driver.apply(step);
  },
});

/**
 * The pointer came to the plan: the 3D gesture lets go of it. False on a section or a sheet
 * while a tool of the 3D view is on: their coordinates are not the plan's.
 */
const planPointer = (setup: EditorSetup, store: Store) => (): boolean => {
  store.set({ place: undefined });
  const { target, toolId } = store.get();
  return drawable(setup.document.model(), target) || toolId === setup.defaultTool;
};

/** What of the interface's state still holds in the changed model. */
const afterChange = (model: Model, { space, selection }: Working): Partial<Working> => {
  const blocks = existing(model, space.blocks);
  return {
    place: undefined,
    space: { ...space, blocks },
    selection: normalizeSelection(model, selection, blocks.group),
  };
};

/** The 3D gesture reads typed values first, and Esc undoes it before anything else. */
const keysWithSpace = (keys: SessionActions, space: Space): SessionActions => ({
  ...keys,
  typed: (text) => space.typed(text) || keys.typed(text),
  escape: () => space.cancel() || keys.escape() || space.actions.leave(),
});

export const createEditorSession = (setup: EditorSetup): EditorSession => {
  const { document } = setup;
  const notifier = createNotifier();
  const store = createWorkingStore(initialWorking([], setup.levelId));
  const derive = (): Drawn => derived(setup, store.get());
  store.set(derive());
  let state = stateOf(document, store.get());
  const driver = createDriver(setup, store, () => {
    space.settle();
    state = stateOf(document, store.get());
    notifier.notify();
  });
  const snap = snapper(store);
  const activate = activator(setup, driver, store);
  const space = createSpace({ setup, driver, store, snap, activate });
  document.subscribe(({ model }) => {
    store.set({ ...derive(), ...afterChange(model, store.get()) });
  });
  activate(undefined);
  return {
    document,
    get levelId() {
      return store.get().levelId;
    },
    ...viewActions(driver, store, derive, document),
    sheetLayouts: () => sheetLayouts(document.model(), setup),
    sheetTones: (layout) => sheetTones(document.model(), layout, setup.solids),
    exchangePrimitives: () => exchangePrimitives(document.model(), store.get(), setup),
    openView: opener(setup, driver, store, () => {
      store.set(derive());
      activate(undefined);
    }),
    state: () => state,
    subscribe: notifier.subscribe,
    activateTool: activate,
    ...pointerActions(driver, store, { snap, onPlan: planPointer(setup, store) }),
    ...keysWithSpace(keyboardActions(driver, store, setup), space),
    space: space.actions,
    ...clipboardActions(driver, store, setup),
    ...panelActions(driver, store, setup),
    finish: () => {
      if (!driver.busy()) return false;
      driver.leaveSequence();
      return true;
    },
    ...historyActions(driver, store, document),
  };
};
