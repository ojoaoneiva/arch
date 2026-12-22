/**
 * One open project in the editor: the document (model + history), the active tool, the
 * selection and the derived plan. Interface state only; the model stays in core (rule 1).
 * React reads it through `subscribe`/`state` (useSyncExternalStore).
 */
import type { CommandError, ElementId, LevelId, ProjectDocument, Vec2 } from "@grafita/core";
import { derivePlan, type DrawingPrimitive, type PlanRegistry } from "@grafita/views";
import {
  hintOnly,
  type Tool,
  type ToolContext,
  type ToolFactory,
  type ToolStep,
} from "./tools/tool.ts";

export const UNAVAILABLE_HINT = "hint.unavailable";

export interface EditorScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
}

export interface EditorState {
  readonly scene: EditorScene;
  readonly hintKey: string;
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

const createNotifier = (): {
  readonly subscribe: EditorSession["subscribe"];
  readonly notify: () => void;
} => {
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notify: () => {
      for (const listener of listeners) listener();
    },
  };
};

/** What the tools and the canvas see; changes only through commands, undo/redo or the tool. */
interface Working {
  primitives: readonly DrawingPrimitive[];
  selection: ReadonlySet<ElementId>;
  tool: Tool;
}

const stateOf = (document: ProjectDocument, working: Working, step: ToolStep): EditorState => ({
  scene: { primitives: working.primitives, selected: working.selection, preview: step.preview },
  hintKey: step.hintKey,
  canUndo: document.canUndo(),
  canRedo: document.canRedo(),
  elementCount: document.model().elements.size,
});

const toolContext = (setup: EditorSetup, working: Working, toleranceMm: number): ToolContext => ({
  levelId: setup.levelId,
  primitives: working.primitives,
  selection: working.selection,
  toleranceMm,
});

export const createEditorSession = (setup: EditorSetup): EditorSession => {
  const { document } = setup;
  const notifier = createNotifier();
  const derive = (): readonly DrawingPrimitive[] =>
    derivePlan(document.model(), setup.levelId, setup.plans);
  const working: Working = { primitives: derive(), selection: new Set(), tool: noTool };
  let state = stateOf(document, working, hintOnly(UNAVAILABLE_HINT));

  const publish = (step: ToolStep): void => {
    state = stateOf(document, working, step);
    notifier.notify();
  };
  const context = (toleranceMm: number): ToolContext => toolContext(setup, working, toleranceMm);
  const apply = (step: ToolStep): void => {
    if (step.selection !== undefined) working.selection = step.selection;
    if (step.command !== undefined) {
      const result = document.execute(step.command);
      if (!result.ok) setup.onCommandError(result.error);
    }
    publish(step);
  };
  const activate = (id: string | undefined): void => {
    const factory = setup.tools.get(id ?? setup.defaultTool);
    working.tool = factory === undefined ? noTool : factory();
    publish(working.tool.start(context(0)));
  };

  const afterHistory = (move: () => unknown) => (): void => {
    move();
    publish(hintOnly(state.hintKey));
  };

  document.subscribe(({ model }) => {
    working.primitives = derive();
    working.selection = retain(working.selection, (id) => model.elements.has(id));
  });
  activate(undefined);

  return {
    document,
    state: () => state,
    subscribe: notifier.subscribe,
    activateTool: activate,
    pointerDown: (point, toleranceMm) => {
      apply(working.tool.pointerDown(context(toleranceMm), point));
    },
    pointerMove: (point, toleranceMm) => {
      apply(working.tool.pointerMove(context(toleranceMm), point));
    },
    undo: afterHistory(document.undo),
    redo: afterHistory(document.redo),
  };
};
