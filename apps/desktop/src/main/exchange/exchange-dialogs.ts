/** System dialogs of the exchange service: the only way an import or export path appears. */
import { dialog, type BrowserWindow, type FileFilter } from "electron";
import type { ExportFormat } from "@grafita/core";
import type { ExchangeDialogs, ImportKind } from "./exchange-service.ts";

const IMPORT_FILTERS: Readonly<Record<ImportKind, FileFilter[]>> = {
  dxf: [{ name: "DXF", extensions: ["dxf"] }],
  skp: [{ name: "SketchUp", extensions: ["skp"] }],
  image: [{ name: "PNG, JPEG", extensions: ["png", "jpg", "jpeg"] }],
  model: [{ name: "glTF (GLB)", extensions: ["glb"] }],
};
const EXPORT_FILTERS: Readonly<Record<ExportFormat, FileFilter[]>> = {
  dxf: [{ name: "DXF", extensions: ["dxf"] }],
  pdf: [{ name: "PDF", extensions: ["pdf"] }],
  skp: [{ name: "SketchUp", extensions: ["skp"] }],
  csv: [{ name: "CSV", extensions: ["csv"] }],
  xlsx: [{ name: "Excel", extensions: ["xlsx"] }],
  png: [{ name: "PNG", extensions: ["png"] }],
};

export const exchangeDialogs = (window: () => BrowserWindow | undefined): ExchangeDialogs => ({
  chooseImport: async (kind) => {
    const parent = window();
    const options = { properties: ["openFile" as const], filters: IMPORT_FILTERS[kind] };
    const result = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options);
    return result.canceled ? undefined : result.filePaths[0];
  },
  chooseExport: async (format) => {
    const parent = window();
    const options = { filters: EXPORT_FILTERS[format] };
    const result = parent
      ? await dialog.showSaveDialog(parent, options)
      : await dialog.showSaveDialog(options);
    return result.canceled ? undefined : result.filePath;
  },
});
