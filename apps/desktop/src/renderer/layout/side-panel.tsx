/** Properties or Navigator, chosen with the segmented control on top (doc 08, sections 11 and 12). */
import { SegmentedControl } from "@grafita/ui";
import type { JSX, ReactNode } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export type PanelTab = "properties" | "navigator";

export interface SidePanelProps {
  readonly tab: PanelTab;
  readonly onTabChange: (tab: PanelTab) => void;
  readonly properties: ReactNode;
  readonly navigator: ReactNode;
}

const isPanelTab = (value: string): value is PanelTab =>
  value === "properties" || value === "navigator";

export const SidePanel = ({
  tab,
  onTabChange,
  properties,
  navigator,
}: SidePanelProps): JSX.Element => {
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
          ]}
          value={tab}
        />
      </div>
      <div className="app-side-panel-body">{tab === "properties" ? properties : navigator}</div>
    </section>
  );
};
