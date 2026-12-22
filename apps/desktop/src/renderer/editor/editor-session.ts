/**
 * One open project in the editor: the document (model + history), the active tool, the
 * selection and the derived plan. Interface state only; the model stays in core (rule 1).
 * React reads it through `subscribe`/`state` (useSyncExternalStore).
 *
 * Every pointer position goes through the snap engine first, so tools receive snapped points;
 * typed values become points too (typed-input), so tools never deal with the keyboard.
 */
import {
  removeElements,
  type CommandError,
  type ElementId,
  type LevelId,
  type ProjectDocument,
  type Vec2,
} from "@grafita/core";
import {
  derivePlan,
  snapPoint,
  type DrawingPrimitive,
  type PlanRegistry,
  type SnapKind,
  type SnapOptions,
} from "@grafita/views";
import { createNotifier } from "./session-notifier.ts";
import {
  hintOnly,
  NO_PREVIEW,
  type Tool,
  type ToolContext,
  type ToolFactory,
  type ToolStep,
} from "./tools/tool.ts";
import { parseTyped, typedPoint } from "./typed-input.ts";

export const UNAVAILABLE_HINT = "hint.unavailable";

export interface EditorScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
}

export interface EditorState {
  readonly scene: EditorScene;
  readonly hintKey: string;
  readonly snapKind: SnapKind | undefined;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly elementCount: number;
}

export interface EditorSetup {
  readonly document: ProjectDocument;
  readonly levelId: LevelId;
  readonly plans: PlanRegistry;
  readonly tools: ReadonlyMap<string, ToolFactory>;
  readonly defaultTool: string;
  readonly onCommandError: (error: CommandError) => void;
}

export interface EditorSession {
  readonly document: ProjectDocument;
  readonly state: () => EditorState;
  readonly subscribe: (listener: () => void) => () => void;
  /** Activates a tool by command id; undefined returns to the default tool. */
  readonly activateTool: (id: string | undefined) => void;
  readonly pointerDown: (point: Vec2, toleranceMm: number) => void;
  readonly pointerMove: (point: Vec2, toleranceMm: number) => void;
  /** A value from the command bar; false when it means nothing to the active tool. */
  readonly typed: (text: string) => boolean;
  /** Enter with an empty bar: commits what the tool has in progress; false when idle. */
  readonly finish: () => boolean;
  /** Esc: ends the sequence (true) or, when there is none, tells the caller to leave the tool. */
  readonly escape: () => boolean;
  readonly setSnapOptions: (options: SnapOptions) => void;
  readonly deleteSelection: () => void;
  readonly selectAll: () => void;
  readonly undo: () => void;
  readonly redo: () => void;
}

const noTool: Tool = {
  start: () => hintOnly(UNAVAILABLE_HINT),
  pointerDown: () => hintOnly(UNAVAILABLE_HINT),
  pointerMove: () => hintOnly(UNAVAILABLE_HINT),
};

const retain = (
  selection: ReadonlySet<ElementId>,
  exists: (id: ElementId) => boolean,
): ReadonlySet<ElementId> => new Set([...selection].filter(exists));

/** What the tools and the canvas see; changes only through commands, undo/redo or the tool. */
interface Working {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selection: ReadonlySet<ElementId>;
  readonly tool: Tool;
  readonly step: ToolStep;
  readonly guides: readonly DrawingPrimitive[];
  readonly snapKind: SnapKind | undefined;
  readonly cursor: Vec2 | undefined;
  readonly tolerance: number;
  readonly options: SnapOptions;
}

/** The session's mutable state lives here, replaced as a whole on every change. */
interface WorkingStore {
  readonly get: () => Working;
  readonly set: (patch: Partial<Working>) => void;
}

const createWorkingStore = (initial: Working): WorkingStore => {
  let current = initial;
  return {
    get: () => current,
    set: (patch) => {
      current = { ...current, ...patch };
    },
  };
};

const stateOf = (document: ProjectDocument, working: Working): EditorState => ({
  scene: {
    primitives: working.primitives,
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
});

const initialWorking = (primitives: readonly DrawingPrimitive[]): Working => ({
  primitives,
  selection: new Set(),
  tool: noTool,
  step: hintOnly(UNAVAILABLE_HINT),
  guides: NO_PREVIEW,
  snapKind: undefined,
  cursor: undefined,
  tolerance: 0,
  options: { objects: true, ortho: false },
});

interface Driver {
  readonly context: () => ToolContext;
  readonly apply: (step: ToolStep) => void;
  readonly busy: () => boolean;
  readonly leaveSequence: () => void;
}

const createDriver = (setup: EditorSetup, store: WorkingStore, publish: () => void): Driver => {
  const { document } = setup;
  const context = (): ToolContext => ({
    levelId: setup.levelId,
    model: document.model(),
    plans: setup.plans,
    primitives: store.get().primitives,
    selection: store.get().selection,
    toleranceMm: store.get().tolerance,
  });
  const apply = (step: ToolStep): void => {
    // Keep the step without its command and selection, so re-publishing it never re-runs them.
    const { command, selection, ...kept } = step;
    store.set(selection === undefined ? { step: kept } : { step: kept, selection });
    if (command !== undefined) {
      const result = document.execute(command);
      if (!result.ok) setup.onCommandError(result.error);
    }
    publish();
  };
  return {
    context,
    apply,
    busy: () => store.get().step.anchor !== undefined || store.get().step.preview.length > 0,
    leaveSequence: () => {
      store.set({ guides: NO_PREVIEW });
      apply(store.get().tool.finish?.(context()) ?? store.get().tool.start(context()));
    },
  };
};

/** Runs the raw pointer through the snap engine and keeps the guides for the scene. */
const snapper =
  (store: WorkingStore) =>
  (raw: Vec2, tolerance: number): Vec2 => {
    store.set({ tolerance, cursor: raw });
    const result = snapPoint(store.get().primitives, raw, tolerance, {
      anchor: store.get().step.anchor,
      options: store.get().options,
    });
    const guides = result.guides.length === 0 ? NO_PREVIEW : result.guides;
    store.set({ guides, snapKind: result.kind });
    return result.point;
  };

type KeyboardActions = Pick<EditorSession, "typed" | "escape" | "deleteSelection" | "selectAll">;

const keyboardActions = (
  driver: Driver,
  store: WorkingStore,
  setup: EditorSetup,
): KeyboardActions => ({
  typed: (text) => {
    const value = parseTyped(text);
    if (value === undefined) return false;
    const own =
      value.kind === "number" ? store.get().tool.typed?.(driver.context(), value.value) : undefined;
    if (own !== undefined) {
      driver.apply(own);
      return true;
    }
    const point = typedPoint(value, store.get().step.anchor, store.get().cursor);
    if (point === undefined) return false;
    driver.apply(store.get().tool.pointerDown(driver.context(), point));
    return true;
  },
  escape: () => {
    if (driver.busy()) {
      driver.leaveSequence();
      return true;
    }
    if (store.get().selection.size === 0) return false;
    driver.apply({ ...store.get().step, selection: new Set() });
    return true;
  },
  deleteSelection: () => {
    if (store.get().selection.size === 0) return;
    const command = removeElements([...store.get().selection]);
    driver.apply({ ...store.get().step, command, selection: new Set() });
  },
  selectAll: () => {
    const onLevel = [...setup.document.model().elements.values()].filter(
      (element) => element.levelId === setup.levelId,
    );
    driver.apply({ ...store.get().step, selection: new Set(onLevel.map((element) => element.id)) });
  },
});

const historyActions = (
  driver: Driver,
  store: WorkingStore,
  document: ProjectDocument,
): Pick<EditorSession, "undo" | "redo"> => {
  const after = (move: () => unknown) => (): void => {
    move();
    driver.apply(hintOnly(store.get().step.hintKey));
  };
  return { undo: after(document.undo), redo: after(document.redo) };
};

export const createEditorSession = (setup: EditorSetup): EditorSession => {
  const { document } = setup;
  const notifier = createNotifier();
  const derive = (): readonly DrawingPrimitive[] =>
    derivePlan(document.model(), setup.levelId, setup.plans);
  const store = createWorkingStore(initialWorking(derive()));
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
    store.set({ primitives: derive() });
    store.set({ selection: retain(store.get().selection, (id) => model.elements.has(id)) });
  });
  activate(undefined);
  return {
    document,
    state: () => state,
    subscribe: notifier.subscribe,
    activateTool: activate,
    pointerDown: (point, toleranceMm) => {
      driver.apply(store.get().tool.pointerDown(driver.context(), snap(point, toleranceMm)));
    },
    pointerMove: (point, toleranceMm) => {
      driver.apply(store.get().tool.pointerMove(driver.context(), snap(point, toleranceMm)));
    },
    ...keyboardActions(driver, store, setup),
    finish: () => {
      if (!driver.busy()) return false;
      driver.leaveSequence();
      return true;
    },
    setSnapOptions: (options) => {
      store.set({ options });
    },
    ...historyActions(driver, store, document),
  };
};
