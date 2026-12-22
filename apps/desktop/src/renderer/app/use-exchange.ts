/**
 * Import and export from the File menu (M1.6–M1.8). The platform picks and reads the file; the
 * editor turns the reply into one undoable command. The outcome is shown for a few seconds in
 * the hint line; failures other than "cancelled" also go to the local log.
 */
import type { PlatformError, PlatformServices, Result } from "@grafita/core";
import { writeDxf } from "@grafita/interop";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { dxfItems } from "../editor/exchange/export-drawing.ts";
import { planImport } from "../editor/exchange/import-drawing.ts";
import type { Translate } from "../i18n/i18n-context.tsx";

export type ExchangeAction = "importDxf" | "exportDxf";
export const EXCHANGE_ACTIONS: readonly ExchangeAction[] = ["importDxf", "exportDxf"];

const NOTICE_MS = 6000;

export interface Exchange {
  readonly actions: Readonly<Record<ExchangeAction, () => void>>;
  /** Outcome of the last import or export, already translated; undefined once it timed out. */
  readonly notice: string | undefined;
}

const failureKey = (error: PlatformError): string =>
  error.code === "file-too-large" ? "exchange.tooLarge" : "exchange.failed";

export const useExchange = (
  platform: PlatformServices,
  session: EditorSession | undefined,
  t: Translate,
): Exchange => {
  const [notice, setNotice] = useState<string | undefined>();
  useEffect(() => {
    if (notice === undefined) return undefined;
    const timer = setTimeout(() => {
      setNotice(undefined);
    }, NOTICE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  const settle = useCallback(
    <T>(reply: Promise<Result<T, PlatformError>>, onValue: (value: T) => void) => {
      void reply.then((result) => {
        if (result.ok) onValue(result.value);
        else if (result.error.code !== "cancelled") {
          platform.diagnostics.reportError("exchange", result.error.code);
          setNotice(t(failureKey(result.error)));
        }
      });
    },
    [platform, t],
  );

  const importDxf = useCallback(() => {
    if (session === undefined) return;
    settle(platform.exchange.importDxf(), (raw) => {
      const plan = planImport(session.document.model(), session.levelId, raw);
      if (plan === undefined) {
        setNotice(t("exchange.failed"));
        return;
      }
      if (plan.command !== undefined) session.execute(plan.command);
      const counts = { added: String(plan.added), skipped: String(plan.skipped) };
      setNotice(t(plan.truncated ? "exchange.importedTruncated" : "exchange.imported", counts));
    });
  }, [platform, session, settle, t]);

  const exportDxf = useCallback(() => {
    if (session === undefined) return;
    const items = dxfItems(session.document.model(), session.state().scene.primitives);
    settle(platform.exchange.exportFile("dxf", writeDxf(items)), () => {
      setNotice(t("exchange.exported"));
    });
  }, [platform, session, settle, t]);

  const actions = useMemo(() => ({ importDxf, exportDxf }), [importDxf, exportDxf]);
  return { actions, notice };
};
