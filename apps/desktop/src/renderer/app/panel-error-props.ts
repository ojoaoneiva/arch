/** Shared props of every panel boundary: translated message and the local error report. */
import type { PlatformServices } from "@grafita/core";
import type { Translate } from "../i18n/i18n-context.tsx";
import type { PanelBoundaryProps } from "../layout/panel-boundary.tsx";

export type PanelErrorProps = Pick<PanelBoundaryProps, "message" | "retryLabel" | "onError">;

export const panelErrorProps = (t: Translate, platform: PlatformServices): PanelErrorProps => ({
  message: t("errors.panelCrashed"),
  retryLabel: t("errors.retry"),
  onError: (panel, error) => {
    platform.diagnostics.reportError(panel, error.message);
  },
});
