/**
 * Named versions and crash recovery (M1.9). Versions live inside the open project (doc 04).
 * Recoverable working copies are those found when the app started, before this session made
 * its own; the renderer only sees an opaque id and the file name (SEC-18).
 */
import { basename } from "node:path";
import {
  err,
  fromSnapshot,
  newUuid,
  ok,
  type PlatformError,
  type ProjectView,
  type RecoverableView,
  type Result,
  type VersionView,
} from "@grafita/core";
import { recoverProject, type OpenProject, type Recoverable } from "@grafita/store";
import { toPlatformError } from "./project-errors.ts";
import { loadOpened, viewOf, type ProjectService } from "./project-service.ts";

type Reply<T> = Promise<Result<T, PlatformError>>;

export interface HistoryService {
  readonly listVersions: () => Reply<readonly VersionView[]>;
  readonly createVersion: (name: string, snapshot: unknown) => Reply<readonly VersionView[]>;
  readonly restoreVersion: (id: string) => Reply<ProjectView>;
  readonly listRecoverable: () => Reply<readonly RecoverableView[]>;
  readonly recover: (id: string) => Reply<ProjectView>;
}

const reply = <T>(value: Result<T, PlatformError>): Reply<T> => Promise.resolve(value);

const withProject = <T>(
  projects: ProjectService,
  run: (project: OpenProject) => Result<T, PlatformError>,
): Reply<T> => {
  const project = projects.current();
  return reply(project === undefined ? err({ code: "no-project" }) : run(project));
};

/** Opens a crash's working copy as the current project; the entry is then used up. */
const recoverFrom = (
  projects: ProjectService,
  recoverable: Map<string, Recoverable>,
  id: string,
): Result<ProjectView, PlatformError> => {
  const entry = recoverable.get(id);
  if (entry === undefined) return err({ code: "not-found" });
  const opened = recoverProject(entry);
  if (!opened.ok) return err(toPlatformError(opened.error));
  const view = loadOpened(opened.value);
  if (view.ok) {
    projects.adopt(opened.value);
    recoverable.delete(id);
  }
  return view;
};

export const createHistoryService = (
  projects: ProjectService,
  found: readonly Recoverable[],
  now: () => Date = () => new Date(),
): HistoryService => {
  const recoverable = new Map(found.map((entry) => [newUuid(), entry] as const));
  return {
    listVersions: () => withProject(projects, (project) => ok(project.listVersions())),
    createVersion: (name, snapshot) =>
      withProject(projects, (project) => {
        const model = fromSnapshot(snapshot);
        if (!model.ok) return err({ code: "invalid-request" });
        const info = { id: newUuid(), name, createdAt: now().toISOString() };
        project.createVersion(info, model.value);
        return ok(project.listVersions());
      }),
    restoreVersion: (id) =>
      withProject(projects, (project) => {
        const model = project.readVersion(id);
        if (!model.ok) {
          return err(
            model.error.code === "version-not-found"
              ? { code: "not-found" }
              : toPlatformError(model.error),
          );
        }
        return ok(viewOf(project, model.value));
      }),
    listRecoverable: () =>
      reply(
        ok(
          [...recoverable].map(([id, entry]) => ({
            id,
            title: entry.projectPath === undefined ? null : basename(entry.projectPath),
            modifiedAt: entry.modifiedAt.toISOString(),
          })),
        ),
      ),
    recover: (id) => reply(recoverFrom(projects, recoverable, id)),
  };
};
