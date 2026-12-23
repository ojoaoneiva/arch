/**
 * The open project as seen from the main process: one at a time, files chosen only through
 * system dialogs (SEC-18). Inputs coming from the renderer are `unknown` and validated here.
 */
import { basename } from "node:path";
import {
  createModel,
  err,
  fromSnapshot,
  newProjectId,
  STANDARD_TYPES,
  ok,
  toSnapshot,
  type Model,
  type PlatformError,
  type ProjectView,
  type Result,
} from "@grafita/core";
import { createProject, openProject, saveCleanCopy, type OpenProject } from "@grafita/store";
import { toPlatformError } from "./project-errors.ts";

export const PROJECT_EXTENSION = ".grafita";

export interface ProjectDialogs {
  readonly chooseProjectToOpen: () => Promise<string | undefined>;
  readonly chooseSaveLocation: (suggestedTitle: string | null) => Promise<string | undefined>;
}

type Reply<T> = Promise<Result<T, PlatformError>>;

export interface ProjectService {
  readonly create: (name: string) => Reply<ProjectView>;
  readonly open: () => Reply<ProjectView>;
  readonly save: (snapshot: unknown) => Reply<ProjectView>;
  readonly saveAs: (snapshot: unknown) => Reply<ProjectView>;
  readonly saveCleanCopy: (snapshot: unknown) => Reply<null>;
  readonly close: () => Reply<null>;
  /** For the history service (not an IPC route): the open project, and adopting another. */
  readonly current: () => OpenProject | undefined;
  readonly adopt: (project: OpenProject) => void;
}

const withExtension = (path: string): string =>
  path.toLowerCase().endsWith(PROJECT_EXTENSION) ? path : `${path}${PROJECT_EXTENSION}`;

const titleOf = (project: OpenProject): string | null => {
  const path = project.projectPath();
  return path === undefined ? null : basename(path);
};

export const viewOf = (project: OpenProject, model: Model): ProjectView => ({
  title: titleOf(project),
  snapshot: toSnapshot(model),
});

export const loadOpened = (opened: OpenProject): Result<ProjectView, PlatformError> => {
  const loaded = opened.load();
  if (!loaded.ok) {
    opened.close();
    return err(toPlatformError(loaded.error));
  }
  return ok(viewOf(opened, loaded.value));
};

interface CopyContext {
  readonly workDir: string;
  readonly dialogs: ProjectDialogs;
  readonly current: OpenProject | undefined;
}

/** "Salvar cópia limpa" (SEC-05); never onto the open project itself, whose versions it keeps. */
const cleanCopyOf = async (
  { workDir, dialogs, current }: CopyContext,
  snapshot: unknown,
): Reply<null> => {
  if (current === undefined) return err({ code: "no-project" });
  const model = fromSnapshot(snapshot);
  if (!model.ok) return err({ code: "invalid-request" });
  const chosen = await dialogs.chooseSaveLocation(titleOf(current));
  if (chosen === undefined) return err({ code: "cancelled" });
  const destination = withExtension(chosen);
  if (destination === current.projectPath()) return err({ code: "invalid-request" });
  const saved = saveCleanCopy(workDir, model.value, destination);
  return saved.ok ? ok(null) : err(toPlatformError(saved.error));
};

export const createProjectService = (workDir: string, dialogs: ProjectDialogs): ProjectService => {
  let current: OpenProject | undefined;
  const replace = (next: OpenProject): void => {
    current?.close();
    current = next;
  };

  const store = async (snapshot: unknown, target: "same" | "ask"): Reply<ProjectView> => {
    if (current === undefined) return err({ code: "no-project" });
    const model = fromSnapshot(snapshot);
    if (!model.ok) return err({ code: "invalid-request" });
    let destination = current.projectPath();
    if (target === "ask" || destination === undefined) {
      const chosen = await dialogs.chooseSaveLocation(titleOf(current));
      if (chosen === undefined) return err({ code: "cancelled" });
      destination = withExtension(chosen);
    }
    current.write(model.value);
    const saved = current.save(destination);
    return saved.ok ? ok(viewOf(current, model.value)) : err(toPlatformError(saved.error));
  };

  return {
    create: (name) => {
      const model = createModel({ id: newProjectId(), name }, STANDARD_TYPES);
      const created = createProject(workDir, model);
      if (!created.ok) return Promise.resolve(err(toPlatformError(created.error)));
      replace(created.value);
      return Promise.resolve(ok(viewOf(created.value, model)));
    },
    open: async () => {
      const path = await dialogs.chooseProjectToOpen();
      if (path === undefined) return err({ code: "cancelled" });
      const opened = openProject(path, workDir);
      if (!opened.ok) return err(toPlatformError(opened.error));
      const view = loadOpened(opened.value);
      if (view.ok) replace(opened.value);
      return view;
    },
    save: (snapshot) => store(snapshot, "same"),
    saveAs: (snapshot) => store(snapshot, "ask"),
    saveCleanCopy: (snapshot) => cleanCopyOf({ workDir, dialogs, current }, snapshot),
    close: () => {
      current?.close();
      current = undefined;
      return Promise.resolve(ok(null));
    },
    current: () => current,
    adopt: replace,
  };
};
