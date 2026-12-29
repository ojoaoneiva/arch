/**
 * Import and export from the File menu (M1.6–M1.8). The platform picks and reads the file; the
 * editor turns the reply into one undoable command. The outcome is shown for a few seconds in
 * the hint line; failures other than "cancelled" also go to the local log.
 */
import { toSnapshot, type PlatformError, type PlatformServices, type Result } from "@grafita/core";
import { writeDxf, writePdf, writeSheetsPdf, type PdfImage } from "@grafita/interop";
import { useCallback, useEffect, useMemo, useState } from "react";
import { tonePdfImages } from "../canvas/tone-pictures.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { dxfItems } from "../editor/exchange/export-drawing.ts";
import { pdfBackground, pdfImages, pdfItems } from "../editor/exchange/export-pdf.ts";
import { pdfSheets } from "../editor/exchange/export-sheets.ts";
import { planImport } from "../editor/exchange/import-drawing.ts";
import { placeImage } from "../editor/exchange/place-image.ts";
import { skpExport } from "../editor/exchange/export-skp.ts";
import { placeSkp } from "../editor/exchange/import-skp.ts";
import { averageColour, importMaterial, placeGlb } from "../editor/exchange/import-library.ts";
import type { Translate } from "../i18n/i18n-context.tsx";

export type ExchangeAction =
  | "saveCleanCopy"
  | "importDxf"
  | "importImage"
  | "importSkp"
  | "importModel"
  | "importMaterial"
  | "exportDxf"
  | "exportPdf"
  | "exportSheets"
  | "exportSkp";

const NOTICE_MS = 6000;

export interface Exchange {
  readonly actions: Readonly<Record<ExchangeAction, () => void>>;
  /** Saves a photo of the 3D view (M5B.19) where the user picks. */
  readonly exportPhoto: (png: Uint8Array) => void;
  /** Outcome of the last import or export, already translated; undefined once it timed out. */
  readonly notice: string | undefined;
}

const failureKey = (error: PlatformError): string =>
  error.code === "file-too-large" ? "exchange.tooLarge" : "exchange.failed";

type Settle = <T>(reply: Promise<Result<T, PlatformError>>, onValue: (value: T) => void) => void;

/** A message that clears itself after NOTICE_MS. */
const useNotice = (): readonly [string | undefined, (notice: string) => void] => {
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
  return [notice, setNotice];
};

/** Runs `onValue` on success; a failure (not a cancel) is logged and shown. */
const useSettle = (
  platform: PlatformServices,
  t: Translate,
  setNotice: (notice: string) => void,
): Settle =>
  useCallback(
    <T>(reply: Promise<Result<T, PlatformError>>, onValue: (value: T) => void) => {
      void reply.then((result) => {
        if (result.ok) onValue(result.value);
        else if (result.error.code !== "cancelled") {
          platform.diagnostics.reportError("exchange", result.error.code);
          setNotice(t(failureKey(result.error)));
        }
      });
    },
    [platform, t, setNotice],
  );

interface ActionContext {
  readonly platform: PlatformServices;
  readonly session: EditorSession;
  readonly settle: Settle;
  readonly setNotice: (notice: string) => void;
  readonly t: Translate;
}

const importDxf = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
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
};

const importImage = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  settle(platform.exchange.importImage(), (file) => {
    const command = placeImage(session.levelId, file);
    const placed = command !== undefined && session.execute(command);
    setNotice(t(placed ? "exchange.imageImported" : "exchange.failed"));
  });
};

/** "Salvar cópia limpa" (M4.8, SEC-05): a copy to send, without versions or unused assets. */
const saveCleanCopy = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  settle(platform.project.saveCleanCopy(toSnapshot(session.document.model())), () => {
    setNotice(t("exchange.cleanCopySaved"));
  });
};

/** A SketchUp model becomes one imported 3D object (M4.11). */
const importSkp = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  settle(platform.exchange.importSkp(), (raw) => {
    const command = placeSkp(session.levelId, raw, t("exchange.skpObject"));
    const placed = command !== undefined && session.execute(command);
    setNotice(t(placed ? "exchange.skpImported" : "exchange.failed"));
  });
};

/** A glTF binary becomes a library object of the project (M8, ADR-063). */
const importModel = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  settle(platform.exchange.importModel(), (raw) => {
    const command = placeGlb(session.levelId, raw, t("exchange.glbObject"));
    const placed = command !== undefined && session.execute(command);
    setNotice(t(placed ? "exchange.modelImported" : "exchange.failed"));
  });
};

/** A picture becomes a material of the project, chosen next in Materiais (M8, ADR-063). */
const importMaterialFile = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  settle(platform.exchange.importImage(), (file) => {
    const grey = [0.5, 0.5, 0.5] as const;
    void averageColour(file)
      .catch(() => grey)
      .then((average) => {
        const model = session.document.model();
        const n = String((model.project.materials?.length ?? 0) + 1);
        const made = importMaterial(model, file, {
          name: t("exchange.materialName", { n }),
          average,
        });
        const done = made !== undefined && session.execute(made.command);
        if (done) session.setDefaults({ material: made.id });
        setNotice(t(done ? "exchange.materialImported" : "exchange.failed"));
      });
  });
};

/** The model's 3D, grouped by category, written by the platform as a .skp. */
const exportSkp = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  const model = skpExport(session.document.model(), (material) =>
    t(`exchange.skpGroup.${material}`),
  );
  if (model === undefined) {
    setNotice(t("exchange.skpNothing"));
    return;
  }
  settle(platform.exchange.exportSkp(model), () => {
    setNotice(t("exchange.exported"));
  });
};

const exportDxf = ({ platform, session, settle, setNotice, t }: ActionContext): void => {
  const items = dxfItems(session.document.model(), session.exchangePrimitives());
  settle(platform.exchange.exportFile("dxf", writeDxf(items)), () => {
    setNotice(t("exchange.exported"));
  });
};

const exportPdf = (context: ActionContext): void => {
  const { scene, model } = context.session.state();
  const caption = (scale: number): string => context.t("exchange.scale", { scale: String(scale) });
  const { tones } = scene;
  const input = {
    items: pdfItems(scene.primitives, scene.inks),
    papers: pdfBackground(scene.primitives, scene.inks, scene.papers),
    images: pdfImages(model, scene.images),
    caption,
  };
  savePdf(context, async () =>
    writePdf({ ...input, images: [...input.images, ...(await tonePdfImages(tones))] }),
  );
};

/** Writes the bytes from `write` to a PDF file the user picks; a failure is shown. */
const savePdf = (context: ActionContext, write: () => Promise<Uint8Array>): void => {
  const { platform, settle, setNotice, t } = context;
  void write().then(
    (bytes) => {
      settle(platform.exchange.exportFile("pdf", bytes), () => {
        setNotice(t("exchange.exported"));
      });
    },
    () => {
      setNotice(t("exchange.failedExport"));
    },
  );
};

/** The project's sheet set as one PDF, a page per sheet (M3.6). */
const exportSheets = (context: ActionContext): void => {
  const layouts = context.session.sheetLayouts();
  if (layouts.length === 0) {
    context.setNotice(context.t("exchange.noSheets"));
    return;
  }
  const tones = layouts.map((layout) => context.session.sheetTones(layout));
  savePdf(context, async () => {
    const images: PdfImage[][] = [];
    // One at a time: each is a large picture.
    for (const placed of tones) images.push(await tonePdfImages(placed));
    return writeSheetsPdf(pdfSheets(layouts, images));
  });
};

const RUNNERS: Readonly<Record<ExchangeAction, (context: ActionContext) => void>> = {
  saveCleanCopy,
  importDxf,
  importImage,
  importSkp,
  importModel,
  importMaterial: importMaterialFile,
  exportDxf,
  exportPdf,
  exportSheets,
  exportSkp,
};

export const useExchange = (
  platform: PlatformServices,
  session: EditorSession | undefined,
  t: Translate,
): Exchange => {
  const [notice, setNotice] = useNotice();
  const settle = useSettle(platform, t, setNotice);
  const actions = useMemo(() => {
    const run = (action: ExchangeAction) => (): void => {
      if (session !== undefined) RUNNERS[action]({ platform, session, settle, setNotice, t });
    };
    return {
      saveCleanCopy: run("saveCleanCopy"),
      importDxf: run("importDxf"),
      importImage: run("importImage"),
      importSkp: run("importSkp"),
      importModel: run("importModel"),
      importMaterial: run("importMaterial"),
      exportDxf: run("exportDxf"),
      exportPdf: run("exportPdf"),
      exportSheets: run("exportSheets"),
      exportSkp: run("exportSkp"),
    };
  }, [platform, session, settle, setNotice, t]);
  const exportPhoto = useCallback(
    (png: Uint8Array) => {
      settle(platform.exchange.exportFile("png", png), () => {
        setNotice(t("exchange.exported"));
      });
    },
    [platform, settle, setNotice, t],
  );
  return { actions, exportPhoto, notice };
};
