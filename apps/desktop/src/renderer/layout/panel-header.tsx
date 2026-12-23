/** The title of Properties: what is shown or selected, and a line under it. Presentational. */
import type { JSX } from "react";

export interface PanelHeaderProps {
  readonly title: string;
  readonly subtitle: string;
}

export const PanelHeader = ({ title, subtitle }: PanelHeaderProps): JSX.Element => (
  <header className="app-panel-header">
    <h2 className="app-panel-title">{title}</h2>
    <p className="app-panel-subtitle">{subtitle}</p>
  </header>
);
