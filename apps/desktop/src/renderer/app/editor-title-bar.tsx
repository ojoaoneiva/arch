/** Title bar bound to the open project: File menu, save, undo/redo state and the window title. */
import type { JSX } from "react";
import { FileMenu } from "../layout/file-menu.tsx";
import { LanguageSelect } from "../layout/language-select.tsx";
import { TitleBar } from "../layout/title-bar.tsx";
import type { EditorProject } from "./use-editor-project.ts";
import { useEditorValue } from "./use-editor-value.ts";

export interface EditorTitleBarProps {
  readonly project: EditorProject;
  readonly exchange: Readonly<Record<string, () => void>>;
  readonly viewTitle: string;
}

export const EditorTitleBar = ({
  project,
  exchange,
  viewTitle,
}: EditorTitleBarProps): JSX.Element => {
  const { actions, session } = project;
  const canUndo = useEditorValue(session, (state) => state.canUndo, false);
  const canRedo = useEditorValue(session, (state) => state.canRedo, false);
  return (
    <TitleBar
      canRedo={canRedo}
      canUndo={canUndo}
      menu={<FileMenu actions={actions} exchange={exchange} />}
      onRedo={actions.redo}
      onSave={actions.save}
      onUndo={actions.undo}
      projectTitle={project.title}
      trailing={<LanguageSelect />}
      viewTitle={viewTitle}
    />
  );
};
