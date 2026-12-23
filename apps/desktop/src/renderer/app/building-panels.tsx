/**
 * Containers of the building panels (M2): properties of the selected building element and its
 * phase, levels, the furniture library and the site. They read the session and turn edits into
 * commands (rule 2); presentation stays in layout/.
 */
import {
  DEFAULT_LATITUDE,
  updateProject,
  type Element,
  type LevelId,
  type Model,
} from "@grafita/core";
import { FURNITURE_FAMILIES, JOINERY_PRESETS } from "@grafita/views";
import type { JSX } from "react";
import { commonPhase, elementFields, PHASE_OPTIONS } from "../editor/bim/element-fields.ts";
import { detailJoinery } from "../editor/bim/joinery-sheet.ts";
import { propertyChange } from "../editor/bim/property-change.ts";
import { elevationMetres, newLevelCommand, sortedLevels } from "../editor/bim/levels.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LibraryPanel } from "../layout/library-panel.tsx";
import { NavigatorPanel, type NavigatorGroup } from "../layout/navigator-panel.tsx";
import { ProjectSettings } from "../layout/project-settings.tsx";
import { PropertiesForm, type FormField } from "../layout/properties-form.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { ProjectDataPanel, useViewGroups } from "./view-panels.tsx";
import { formatNumber } from "@grafita/i18n";

/** Level elevations in metres with a sign: +2,92. */
const ELEVATION = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
} as const;

type Props = { readonly session: EditorSession };

const JOINERY_LIBRARY_KEYS = {
  title: "panel.joinery",
  group: "joinery.groups",
  item: "joinery.preset",
} as const;

/** "Detalhar marcenaria": the detail view and its sheet, then the sheet opens (M4.4). */
const DetailJoinery = ({ session, run }: Props & { readonly run: Element }): JSX.Element => {
  const t = useTranslate();
  return (
    <button
      className="app-link-button"
      onClick={() => {
        const detail = detailJoinery(session.state().model, run, t);
        if (session.execute(detail.command))
          session.openView({ kind: "sheet", id: detail.sheet.id });
      }}
      type="button"
    >
      {t("joinery.detail")}
    </button>
  );
};

/** Building properties and phase of the selection; nothing when it holds no building element. */
export const BuildingProperties = ({ session }: Props): JSX.Element | null => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const elements = [...selection].flatMap((id) => model.elements.get(id) ?? []);
  const single = elements.length === 1 ? elements[0] : undefined;
  const fields = single === undefined ? [] : elementFields(model, single);
  if (elements.length === 0) return null;
  const phase: FormField = {
    key: "phase",
    labelKey: "properties.phase",
    kind: "select",
    value: commonPhase(elements) ?? "",
    options: PHASE_OPTIONS,
  };
  return (
    <>
      <PropertiesForm
        fields={[...fields, phase]}
        onChange={(key, value) => {
          const change = propertyChange(elements, fields, key, value);
          if (change.command === undefined || !session.execute(change.command)) return;
          if (change.defaults !== undefined) session.setDefaults(change.defaults);
        }}
      />
      {single?.kind === "joinery" ? <DetailJoinery run={single} session={session} /> : null}
    </>
  );
};

const parseDecimal = (value: string): number => Number(value.replace(",", "."));

/** Latitude and north of the site (sun of the 3D view, M2.7). */
const SiteSettings = ({ session, model }: Props & { readonly model: Model }): JSX.Element => {
  const project = (patch: Parameters<typeof updateProject>[0]): void => {
    session.execute(updateProject(patch));
  };
  return (
    <ProjectSettings
      latitude={model.project.latitude ?? DEFAULT_LATITUDE}
      northDegrees={Math.round((((model.project.north ?? 0) * 180) / Math.PI) * 10) / 10}
      onLatitude={(value) => {
        const latitude = parseDecimal(value);
        if (Number.isFinite(latitude)) project({ latitude });
      }}
      onNorth={(value) => {
        const degrees = parseDecimal(value);
        if (Number.isFinite(degrees)) project({ north: (degrees * Math.PI) / 180 });
      }}
    />
  );
};

export interface BuildingNavigatorProps extends Props {
  /** Starts the furniture tool (through the toolbar state, so its button lights up). */
  readonly onPlaceFurniture: () => void;
  /** Starts the joinery tool with the preset chosen in the library. */
  readonly onPlaceJoinery: () => void;
}

const levelsGroup = (
  session: EditorSession,
  levels: NavigatorGroup["items"],
  t: (key: string, values?: Readonly<Record<string, string>>) => string,
): NavigatorGroup => {
  const { model, levelId, target } = session.state();
  return {
    id: "levels",
    titleKey: "panel.levels",
    items: levels,
    active: target.kind === "level" ? levelId : undefined,
    onSelect: (id) => {
      session.setLevel(id as LevelId);
    },
    add: {
      labelKey: "panel.addLevel",
      onAdd: () => {
        const { command, level } = newLevelCommand(model, (n) =>
          t("panel.levelName", { n: String(n) }),
        );
        if (session.execute(command)) session.setLevel(level.id);
      },
    },
  };
};

export const BuildingNavigator = ({
  session,
  onPlaceFurniture,
  onPlaceJoinery,
}: BuildingNavigatorProps): JSX.Element => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  useEditorValue(session, (s) => s.levelId, session.state().levelId);
  useEditorValue(session, (s) => s.target, session.state().target);
  const viewGroups = useViewGroups(session);
  const defaults = useEditorValue(session, (s) => s.defaults, session.state().defaults);
  const metres = (value: number): string => formatNumber(value, t("app.locale"), ELEVATION);
  const levels = sortedLevels(model).map((level) => ({
    id: level.id,
    title: level.name,
    detail: metres(elevationMetres(level)),
  }));
  return (
    <>
      <NavigatorPanel groups={[levelsGroup(session, levels, t), ...viewGroups]} />
      <LibraryPanel
        active={defaults.family}
        items={FURNITURE_FAMILIES.map((f) => ({ id: f.id, group: f.group }))}
        onPlace={(id) => {
          session.setDefaults({ family: id });
          onPlaceFurniture();
        }}
      />
      <LibraryPanel
        active={defaults.joinery}
        items={JOINERY_PRESETS.map((p) => ({ id: p.id, group: p.group }))}
        keys={JOINERY_LIBRARY_KEYS}
        onPlace={(id) => {
          session.setDefaults({ joinery: id });
          onPlaceJoinery();
        }}
      />
      <SiteSettings model={model} session={session} />
      <ProjectDataPanel session={session} />
    </>
  );
};
