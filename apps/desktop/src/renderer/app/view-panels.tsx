/**
 * Containers of the documentation panels (M3): saved views and sheets in the navigator, the
 * properties of the open view or sheet, and the project data printed in title blocks. They read
 * the session and turn edits into commands (rule 2); presentation stays in layout/.
 */
import {
  putSheet,
  putView,
  removeSheet,
  removeView,
  updateProject,
  type Model,
  type SheetId,
  type ViewId,
} from "@grafita/core";
import type { JSX } from "react";
import { finishChange, finishFields } from "../editor/bim/finish-fields.ts";
import {
  ADD_VIEW_OPTIONS,
  isAddViewOption,
  newPlanView,
  newSheet,
  sortedSheets,
  sortedViews,
} from "../editor/bim/saved-views.ts";
import { infoChange, infoFields, sheetChange, sheetFields } from "../editor/bim/sheet-fields.ts";
import { viewChange, viewFields } from "../editor/bim/view-fields.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import type { ViewTarget } from "../editor/view-target.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { FormSection } from "../layout/form-section.tsx";
import type { NavigatorGroup } from "../layout/navigator-panel.tsx";
import { useEditorValue } from "./use-editor-value.ts";

type Props = { readonly session: EditorSession };

const openViewId = (target: ViewTarget): ViewId | undefined =>
  target.kind === "view" ? target.id : undefined;

const viewsGroup = (session: EditorSession, model: Model, t: Translate): NavigatorGroup => {
  const { target, levelId } = session.state();
  return {
    id: "views",
    titleKey: "panel.views",
    items: sortedViews(model).map((v) => ({
      id: v.id,
      title: v.name,
      detail: t(`views.kind.${v.kind}`),
    })),
    active: openViewId(target),
    onSelect: (id) => {
      session.openView({ kind: "view", id: id as ViewId });
    },
    add: {
      labelKey: "panel.addView",
      options: ADD_VIEW_OPTIONS.map((o) => ({ value: o, labelKey: `views.new.${o}` })),
      onAdd: (option) => {
        if (!isAddViewOption(option)) return;
        const view = newPlanView(model, levelId, option, t);
        if (session.execute(putView(view))) session.openView({ kind: "view", id: view.id });
      },
    },
  };
};

const sheetsGroup = (session: EditorSession, model: Model, t: Translate): NavigatorGroup => {
  const { target } = session.state();
  return {
    id: "sheets",
    titleKey: "panel.sheets",
    items: sortedSheets(model).map((s) => ({
      id: s.id,
      title: `${s.number} · ${s.name}`,
      detail: s.size,
    })),
    active: target.kind === "sheet" ? target.id : undefined,
    onSelect: (id) => {
      session.openView({ kind: "sheet", id: id as SheetId });
    },
    add: {
      labelKey: "panel.addSheet",
      onAdd: () => {
        const sheet = newSheet(model, openViewId(target), t);
        if (session.execute(putSheet(sheet))) session.openView({ kind: "sheet", id: sheet.id });
      },
    },
  };
};

/** The navigator groups of saved views and sheets. */
export const useViewGroups = (session: EditorSession): readonly NavigatorGroup[] => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  useEditorValue(session, (s) => s.target, session.state().target);
  return [viewsGroup(session, model, t), sheetsGroup(session, model, t)];
};

const ViewProperties = ({ session, id }: Props & { readonly id: ViewId }): JSX.Element | null => {
  const view = session.state().model.views.get(id);
  if (view === undefined) return null;
  return (
    <FormSection
      deleteKey="panel.deleteView"
      fields={viewFields(view)}
      onChange={(key, value) => {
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
  if (target.kind === "view") return <ViewProperties id={target.id} session={session} />;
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
