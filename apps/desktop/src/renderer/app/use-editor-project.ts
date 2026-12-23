/**
 * The open project as the interface sees it. New and Open build a fresh editor session from
 * the platform's snapshot; Save sends the current model and keeps the session (and its undo
 * history). Failures other than "cancelled" go to the local log.
 */
import type { PlatformServices, ProjectFiles, ProjectView } from "@grafita/core";
import { toSnapshot } from "@grafita/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EditAction } from "../commands/edit-shortcuts.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { openEditor } from "../editor/open-editor.ts";
import type { Translate } from "../i18n/i18n-context.tsx";
import { usePlatformReply, type Reply } from "./use-platform-reply.ts";
import { formatNumber } from "@grafita/i18n";

/** Room areas show two decimals (12,40 m²). */
const AREA = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

interface OpenProject {
  readonly session: EditorSession;
  /** File name once saved, otherwise the project name. */
  readonly title: string;
}

export type EditActions = Readonly<Record<EditAction, () => void>>;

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
  untitled: string,
  session: EditorSession | undefined,
): EditActions => ({
  new: () => {
    load(files.create(untitled));
  },
  open: () => {
    load(files.open());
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
});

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
          formatArea: (m2) =>
            t("units.squareMetres", { value: formatNumber(m2, t("app.locale"), AREA) }),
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

  const untitled = t("app.untitledProject");
  useEffect(() => {
    load(platform.project.create(untitled));
  }, [platform, load, untitled]);

  const actions = useMemo(
    () => editActions(platform.project, { load, store }, untitled, project?.session),
    [platform, load, store, untitled, project],
  );

  return { session: project?.session, title: project?.title ?? "", actions };
};
