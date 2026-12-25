/**
 * Properties, Navigator or Library, chosen with the segmented control on top (doc 08, sections
 * 11 and 12; the content library since M8).
 */
import { SegmentedControl } from "@grafita/ui";
import type { JSX, ReactNode } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export type PanelTab = "properties" | "navigator" | "library";

export interface SidePanelProps {
  readonly tab: PanelTab;
  readonly onTabChange: (tab: PanelTab) => void;
  readonly properties: ReactNode;
  readonly navigator: ReactNode;
  readonly library?: ReactNode;
}

const isPanelTab = (value: string): value is PanelTab =>
  value === "properties" || value === "navigator" || value === "library";

const BODIES = (p: SidePanelProps): Readonly<Record<PanelTab, ReactNode>> => ({
  properties: p.properties,
  navigator: p.navigator,
  library: p.library,
});

export const SidePanel = (props: SidePanelProps): JSX.Element => {
  const { tab, onTabChange, library } = props;
  const t = useTranslate();
  return (
    <section aria-label={t("panel.label")} className="app-side-panel">
      <div className="app-side-panel-header">
        <SegmentedControl
          label={t("panel.label")}
          onValueChange={(value) => {
            if (isPanelTab(value)) onTabChange(value);
          }}
          options={[
            { value: "properties", label: t("panel.properties") },
            { value: "navigator", label: t("panel.navigator") },
            ...(library === undefined ? [] : [{ value: "library", label: t("panel.library") }]),
          ]}
          value={tab}
        />
      </div>
      <div className="app-side-panel-body">{BODIES(props)[tab]}</div>
    </section>
  );
};
