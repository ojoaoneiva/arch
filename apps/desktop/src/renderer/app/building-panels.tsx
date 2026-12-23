/**
 * Containers of the building panels (M2): properties of the selected building element and its
 * phase, levels, the furniture library and the site. They read the session and turn edits into
 * commands (rule 2); presentation stays in layout/.
 */
import { DEFAULT_LATITUDE, updateProject, type LevelId, type Model } from "@grafita/core";
import { FURNITURE_FAMILIES } from "@grafita/views";
import type { JSX } from "react";
import { commonPhase, elementFields, PHASE_OPTIONS } from "../editor/bim/element-fields.ts";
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
    <PropertiesForm
      fields={[...fields, phase]}
      onChange={(key, value) => {
        const change = propertyChange(elements, fields, key, value);
        if (change.command === undefined || !session.execute(change.command)) return;
        if (change.defaults !== undefined) session.setDefaults(change.defaults);
      }}
    />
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
}: BuildingNavigatorProps): JSX.Element => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  useEditorValue(session, (s) => s.levelId, session.state().levelId);
  useEditorValue(session, (s) => s.target, session.state().target);
  const viewGroups = useViewGroups(session);
  const family = useEditorValue(session, (s) => s.defaults.family, session.state().defaults.family);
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
        active={family}
        items={FURNITURE_FAMILIES.map((f) => ({ id: f.id, group: f.group }))}
        onPlace={(id) => {
          session.setDefaults({ family: id });
          onPlaceFurniture();
        }}
      />
      <SiteSettings model={model} session={session} />
      <ProjectDataPanel session={session} />
    </>
  );
};
