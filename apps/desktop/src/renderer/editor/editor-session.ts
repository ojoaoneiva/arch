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
  derivePlan,
  imagePlacements,
  type DrawingPrimitive,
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
  type Working,
} from "./session-working.ts";
import type { ToolFactory } from "./tools/tool.ts";
import type { BimDefaults } from "./tools/bim/bim-defaults.ts";

export { UNAVAILABLE_HINT } from "./session-working.ts";

export interface EditorScene {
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
  readonly levelId: LevelId;
  readonly phases: ReadonlySet<Phase> | undefined;
  readonly selection: ReadonlySet<ElementId>;
  readonly defaults: BimDefaults;
}

export interface EditorSetup extends SessionSetup {
  readonly tools: ReadonlyMap<string, ToolFactory>;
  readonly defaultTool: string;
}

export interface EditorSession extends SessionActions, PanelActions, ViewActions {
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
  /** Enter with an empty bar: commits what the tool has in progress; false when idle. */
  readonly finish: () => boolean;
  readonly undo: () => void;
  readonly redo: () => void;
}

const stateOf = (document: ProjectDocument, working: Working): EditorState => ({
  scene: {
    primitives: working.primitives,
    images: working.images,
    selected: working.selection,
    preview:
      working.guides.length === 0
        ? working.step.preview
        : [...working.step.preview, ...working.guides],
  },
  hintKey: working.step.hintKey,
  snapKind: working.snapKind,
  canUndo: document.canUndo(),
  canRedo: document.canRedo(),
  elementCount: document.model().elements.size,
  model: document.model(),
  currentLayer: working.currentLayer,
  textEntry: working.step.textEntry === true,
  levelId: working.levelId,
  phases: working.phases,
  selection: working.selection,
  defaults: working.defaults,
});

/** The drawn plan, what of it may be picked (locked layers are drawn, not picked) and the images. */
const derived = (
  setup: EditorSetup,
  view: Pick<Working, "levelId" | "phases">,
): Pick<Working, "primitives" | "pickable" | "images"> => {
  const model = setup.document.model();
  const primitives = derivePlan(model, view.levelId, setup.plans, { phases: view.phases });
  const pickable = primitives.filter((p) => !isLocked(model, p.source));
  return {
    primitives,
    pickable: pickable.length === primitives.length ? primitives : pickable,
    images: imagePlacements(model, view.levelId),
  };
};

export const createEditorSession = (setup: EditorSetup): EditorSession => {
  const { document } = setup;
  const notifier = createNotifier();
  const store = createWorkingStore(initialWorking([], setup.levelId));
  const derive = (): Pick<Working, "primitives" | "pickable" | "images"> =>
    derived(setup, store.get());
  store.set(derive());
  let state = stateOf(document, store.get());
  const driver = createDriver(setup, store, () => {
    state = stateOf(document, store.get());
    notifier.notify();
  });
  const snap = snapper(store);
  const activate = (id: string | undefined): void => {
    if (driver.busy()) driver.leaveSequence();
    const factory = setup.tools.get(id ?? setup.defaultTool);
    store.set({ tool: factory === undefined ? noTool : factory() });
    driver.apply(store.get().tool.start(driver.context()));
  };
  document.subscribe(({ model }) => {
    store.set({ ...derive(), selection: normalizeSelection(model, store.get().selection) });
  });
  activate(undefined);
  return {
    document,
    get levelId() {
      return store.get().levelId;
    },
    ...viewActions(driver, store, derive, document),
    state: () => state,
    subscribe: notifier.subscribe,
    activateTool: activate,
    pointerDown: (point, toleranceMm, additive = false) => {
      store.set({ additive });
      driver.apply(store.get().tool.pointerDown(driver.context(), snap(point, toleranceMm)));
    },
    pointerMove: (point, toleranceMm) => {
      driver.apply(store.get().tool.pointerMove(driver.context(), snap(point, toleranceMm)));
    },
    ...keyboardActions(driver, store, setup),
    ...panelActions(driver, store, setup),
    finish: () => {
      if (!driver.busy()) return false;
      driver.leaveSequence();
      return true;
    },
    ...historyActions(driver, store, document),
  };
};
