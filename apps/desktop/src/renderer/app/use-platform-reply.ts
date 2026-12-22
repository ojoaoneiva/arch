/** Turns platform replies into interface updates; failures (not "cancelled") go to the local log. */
import type { PlatformError, PlatformServices, ProjectView, Result } from "@grafita/core";
import { useCallback, useMemo } from "react";

export type Reply = Promise<Result<ProjectView, PlatformError>>;

export interface PlatformReply {
  readonly settle: (reply: Reply, onView: (view: ProjectView) => void) => void;
  readonly report: (where: string, code: string) => void;
}

export const usePlatformReply = (platform: PlatformServices): PlatformReply => {
  const report = useCallback(
    (where: string, code: string) => {
      platform.diagnostics.reportError(where, code);
    },
    [platform],
  );
  const settle = useCallback(
    (reply: Reply, onView: (view: ProjectView) => void) => {
      void reply.then((result) => {
        if (result.ok) onView(result.value);
        else if (result.error.code !== "cancelled") report("project", result.error.code);
      });
    },
    [report],
  );
  return useMemo(() => ({ settle, report }), [settle, report]);
};
