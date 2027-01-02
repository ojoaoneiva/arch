/**
 * The open project as the interface sees it. New and Open build a fresh editor session from
 * the platform's snapshot; Save sends the current model and keeps the session (and its undo
 * history). Failures other than "cancelled" go to the local log.
 */
import type { PlatformServices, ProjectFiles, ProjectView } from "@grafita/core";
import { ok, toSnapshot } from "@grafita/core";
import { modelProject } from "../editor/model-project/model-project.ts";
import { demoDusk } from "../editor/model-project/demo-dusk.ts";
import { demoExterior } from "../editor/model-project/demo-exterior.ts";
import { demoInterior } from "../editor/model-project/demo-interior.ts";
import { demoMaquette } from "../editor/model-project/demo-maquette.ts";
import { demoTropical } from "../editor/model-project/demo-tropical.ts";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EditAction } from "../commands/edit-shortcuts.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { openEditor } from "../editor/open-editor.ts";
import type { Translate } from "../i18n/i18n-context.tsx";
import { usePlatformReply, type Reply } from "./use-platform-reply.ts";
import { viewFormat } from "./view-format.ts";

interface OpenProject {
  readonly session: EditorSession;
  /** File name once saved, otherwise the project name. */
  readonly title: string;
}

export type EditActions = Readonly<Record<EditAction, () => void>>;

interface Names {
  readonly untitled: string;
  readonly model: string;
  readonly interior: string;
  readonly exterior: string;
  readonly tropical: string;
  readonly maquette: string;
  readonly dusk: string;
}

/** A new, unsaved project from the platform, holding a built snapshot. */
const withContent = (
  files: ProjectFiles,
  name: string,
  build: (name: string) => ProjectView["snapshot"],
): Reply =>
  files
    .create(name)
    .then((reply) => (reply.ok ? ok({ ...reply.value, snapshot: build(name) }) : reply));

export interface EditorProject {
  readonly session: EditorSession | undefined;
  readonly title: string;
  readonly actions: EditActions;
}

interface Loaders {
  readonly load: (reply: Reply) => void;
  readonly store: (save: ProjectFiles["save"]) => void;
}

const editActions = (
  files: ProjectFiles,
  { load, store }: Loaders,
  names: Names,
  session: EditorSession | undefined,
): EditActions => ({
  new: () => {
    load(files.create(names.untitled));
  },
  open: () => {
    load(files.open());
  },
  // A new project from the platform (no file yet), holding the model project's content.
  openModel: () => {
    load(withContent(files, names.model, modelProject));
  },
  openDemoInterior: () => {
    load(withContent(files, names.interior, demoInterior));
  },
  openDemoExterior: () => {
    load(withContent(files, names.exterior, demoExterior));
  },
  openDemoTropical: () => {
    load(withContent(files, names.tropical, demoTropical));
  },
  openDemoDusk: () => {
    load(withContent(files, names.dusk, demoDusk));
  },
  openDemoMaquette: () => {
    load(withContent(files, names.maquette, demoMaquette));
  },
  save: () => {
    store(files.save);
  },
  saveAs: () => {
    store(files.saveAs);
  },
  undo: () => session?.undo(),
  redo: () => session?.redo(),
  selectAll: () => session?.selectAll(),
  copy: () => session?.copySelection(),
  cut: () => session?.cutSelection(),
  paste: () => session?.paste(),
  duplicate: () => session?.duplicateSelection(),
});

/** The names of new projects, in the interface language. */
const useNames = (t: Translate): Names => {
  const untitled = t("app.untitledProject");
  const model = t("app.modelProject");
  const interior = t("app.demoInterior");
  const exterior = t("app.demoExterior");
  const tropical = t("app.demoTropical");
  const maquette = t("app.demoMaquette");
  const dusk = t("app.demoDusk");
  return useMemo(
    () => ({ untitled, model, interior, exterior, tropical, maquette, dusk }),
    [untitled, model, interior, exterior, tropical, maquette, dusk],
  );
};

const titleOf = (view: ProjectView): string => view.title ?? view.snapshot.project.name;

export const useEditorProject = (platform: PlatformServices, t: Translate): EditorProject => {
  const [project, setProject] = useState<OpenProject | undefined>();
  const { settle, report } = usePlatformReply(platform);
  const groundLevelName = t("views.groundLevel");
  const load = useCallback(
    (reply: Reply) => {
      settle(reply, (view) => {
        const onCommandError = ({ code }: { readonly code: string }): void => {
          report("command", code);
        };
        const editor = openEditor(view.snapshot, {
          groundLevelName,
          onCommandError,
          viewFormat: viewFormat(t),
          translate: t,
          roomName: (n) => t("rooms.defaultName", { n: String(n) }),
        });
        if (editor.ok) setProject({ session: editor.value, title: titleOf(view) });
        else report("project", editor.error.code);
      });
    },
    [settle, report, groundLevelName, t],
  );
  const store = useCallback(
    (save: ProjectFiles["save"]) => {
      if (project === undefined) return;
      settle(save(toSnapshot(project.session.document.model())), (view) => {
        setProject({ session: project.session, title: titleOf(view) });
      });
    },
    [project, settle],
  );

  const names = useNames(t);
  useEffect(() => {
    load(platform.project.create(names.untitled));
  }, [platform, load, names.untitled]);

  const actions = useMemo(
    () => editActions(platform.project, { load, store }, names, project?.session),
    [platform, load, store, names, project],
  );

  return { session: project?.session, title: project?.title ?? "", actions };
};
