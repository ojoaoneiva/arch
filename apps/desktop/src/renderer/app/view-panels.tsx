/**
 * Containers of the documentation panels (M3): the properties of the open view or sheet, and the project data printed in title blocks. They read
 * the session and turn edits into commands (rule 2); presentation stays in layout/.
 */
import {
  putSheet,
  putView,
  removeSheet,
  removeView,
  updateProject,
  type SheetId,
  type ViewId,
} from "@grafita/core";
import type { JSX } from "react";
import { inkCommand, inkFields } from "../editor/bim/ink-fields.ts";
import { finishChange, finishFields } from "../editor/bim/finish-fields.ts";
import { infoChange, infoFields, sheetChange, sheetFields } from "../editor/bim/sheet-fields.ts";
import { viewChange, viewFields, viewNote } from "../editor/bim/view-fields.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { FormSection } from "../layout/form-section.tsx";
import { HiddenRowContainer } from "./conceal-containers.tsx";
import { useEditorValue } from "./use-editor-value.ts";

type Props = { readonly session: EditorSession };

const ViewProperties = ({ session, id }: Props & { readonly id: ViewId }): JSX.Element | null => {
  const { model } = session.state();
  const view = model.views.get(id);
  if (view === undefined) return null;
  return (
    <FormSection
      deleteKey="panel.deleteView"
      fields={viewFields(view, view.style === "monochrome" ? inkFields(model, view) : [])}
      noteKey={viewNote(view)}
      onChange={(key, value) => {
        const ink = inkCommand(model, view, key, value);
        if (ink !== undefined) session.execute(ink);
        const changed = viewChange(view, key, value);
        if (changed !== undefined) session.execute(putView(changed));
      }}
      onDelete={() => {
        session.execute(removeView(id));
      }}
      titleKey={`views.kind.${view.kind}`}
    />
  );
};

const SheetProperties = ({ session, id }: Props & { readonly id: SheetId }): JSX.Element | null => {
  const { model } = session.state();
  const sheet = model.sheets.get(id);
  if (sheet === undefined) return null;
  return (
    <FormSection
      deleteKey="panel.deleteSheet"
      fields={sheetFields(model, sheet)}
      onChange={(key, value) => {
        const changed = sheetChange(sheet, key, value);
        if (changed !== undefined) session.execute(putSheet(changed));
      }}
      onDelete={() => {
        session.execute(removeSheet(id));
      }}
      titleKey="panel.sheet"
    />
  );
};

/** The open view or sheet, when nothing is selected. */
export const ShownProperties = ({ session }: Props): JSX.Element | null => {
  useEditorValue(session, (s) => s.model, session.state().model);
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  if (selection.size > 0) return null;
  if (target.kind === "view")
    return (
      <>
        <ViewProperties id={target.id} session={session} />
        {/* A 3D view hides by its own row, with the rest of its scene. */}
        {session.state().model.views.get(target.id)?.kind === "3d" ? null : (
          <HiddenRowContainer pane="plan" session={session} />
        )}
      </>
    );
  if (target.kind === "sheet") return <SheetProperties id={target.id} session={session} />;
  return null;
};

/** Title-block data and the list of finishes (M3.5, M3.8). */
export const ProjectDataPanel = ({ session }: Props): JSX.Element => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const { info } = model.project;
  const finishes = model.project.finishes ?? [];
  return (
    <>
      <FormSection
        fields={infoFields(info)}
        onChange={(key, value) => {
          const changed = infoChange(info, key, value);
          if (changed !== undefined) session.execute(updateProject({ info: changed }));
        }}
        titleKey="panel.titleBlock"
      />
      <FormSection
        fields={finishFields(finishes)}
        onChange={(key, value) => {
          const changed = finishChange(finishes, key, value);
          if (changed !== undefined) session.execute(updateProject({ finishes: changed }));
        }}
        titleKey="panel.finishes"
      />
    </>
  );
};
