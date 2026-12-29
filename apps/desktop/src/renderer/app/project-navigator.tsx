/**
 * The Navigator bound to the session (design board "Navegador do projeto", M5B): Projeto with the
 * project tree, its foot (new view, new sheet) and the project data; Camadas with the layers.
 * Edits become commands (rule 2); presentation stays in layout/.
 */
import { putSheet, putView } from "@grafita/core";
import { formatNumber } from "@grafita/i18n";
import { SegmentedControl } from "@grafita/ui";
import { useState, type JSX } from "react";
import { newLevelCommand } from "../editor/bim/levels.ts";
import { projectTree, type TreeOpen } from "../editor/bim/navigator-tree.ts";
import {
  duplicateCommand,
  removeCommand,
  renameCommand,
  rowActions,
} from "../editor/bim/tree-actions.ts";
import type { TreeRowActions } from "../layout/project-tree.tsx";
import {
  ADD_VIEW_OPTIONS,
  isAddViewOption,
  newPlanView,
  newSheet,
} from "../editor/bim/saved-views.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { NavigatorFooter } from "../layout/navigator-footer.tsx";
import { ProjectTree } from "../layout/project-tree.tsx";
import { ProjectData } from "./building-panels.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { LayersContainer } from "./use-drawing-panels.tsx";

type Props = { readonly session: EditorSession };

/** Level elevations in metres with a sign: +2,92. */
const ELEVATION = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
} as const;

const opener =
  (session: EditorSession) =>
  (open: TreeOpen): void => {
    if (open.kind === "level") session.setLevel(open.id);
    else if (open.kind === "element") {
      if (session.state().levelId !== open.levelId) session.setLevel(open.levelId);
      session.select([open.id]);
    } else session.openView(open);
  };

/** Renomear, Duplicar and Excluir of the row menu (M5B.5), each one command. */
const useRowActions = (session: EditorSession): TreeRowActions => {
  const t = useTranslate();
  const run = (command: ReturnType<typeof removeCommand>): void => {
    if (command !== undefined) session.execute(command);
  };
  return {
    of: rowActions,
    isolate: (open) => {
      if (open.kind === "level") session.space.isolate(open.id);
    },
    rename: (open, name) => {
      run(renameCommand(session.document.model(), open, name));
    },
    duplicate: (open) => {
      const copy = (name: string): string => t("panel.copyName", { name });
      run(duplicateCommand(session.document.model(), open, copy));
    },
    remove: (open) => {
      run(removeCommand(open));
    },
  };
};

const useTree = (session: EditorSession) => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  const levelId = useEditorValue(session, (s) => s.levelId, session.state().levelId);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const metres = (value: number): string => formatNumber(value, t("app.locale"), ELEVATION);
  return projectTree({ model, target, levelId, selection, t, metres });
};

const ProjectTab = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const nodes = useTree(session);
  const actions = useRowActions(session);
  const addLevel = (): void => {
    const { command, level } = newLevelCommand(session.state().model, (n) =>
      t("panel.levelName", { n: String(n) }),
    );
    if (session.execute(command)) session.setLevel(level.id);
  };
  return (
    <>
      <ProjectTree
        actions={actions}
        adds={[{ folder: "levels", labelKey: "panel.addLevel", run: addLevel }]}
        nodes={nodes}
        onOpen={opener(session)}
      />
      <ProjectData session={session} />
      <NavigatorFooter
        onAddSheet={() => {
          const { model, target } = session.state();
          const sheet = newSheet(model, target.kind === "view" ? target.id : undefined, t);
          if (session.execute(putSheet(sheet))) session.openView({ kind: "sheet", id: sheet.id });
        }}
        onAddView={(option) => {
          if (!isAddViewOption(option)) return;
          const { model, levelId } = session.state();
          const view = newPlanView(model, levelId, option, t);
          if (session.execute(putView(view))) session.openView({ kind: "view", id: view.id });
        }}
        viewOptions={ADD_VIEW_OPTIONS.map((o) => ({ value: o, labelKey: `views.new.${o}` }))}
      />
    </>
  );
};

type NavigatorTab = "project" | "layers";

/** Projeto | Camadas, as the design board shows them. */
export const ProjectNavigator = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const [tab, setTab] = useState<NavigatorTab>("project");
  return (
    <div className="app-navigator">
      <SegmentedControl
        label={t("panel.navigator")}
        onValueChange={(value) => {
          setTab(value === "layers" ? "layers" : "project");
        }}
        options={[
          { value: "project", label: t("panel.project") },
          { value: "layers", label: t("panel.layers") },
        ]}
        value={tab}
      />
      {tab === "project" ? <ProjectTab session={session} /> : <LayersContainer session={session} />}
    </div>
  );
};
