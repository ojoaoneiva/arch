/** System file dialogs: the only way a path enters the app (SEC-18). */
import { dialog, type BrowserWindow } from "electron";
import type { ProjectDialogs } from "./project-service.ts";

const FILTERS = [{ name: "Grafita", extensions: ["grafita"] }];

export const electronDialogs = (window: () => BrowserWindow | undefined): ProjectDialogs => ({
  chooseProjectToOpen: async () => {
    const parent = window();
    const options = { properties: ["openFile" as const], filters: FILTERS };
    const result = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options);
    return result.canceled ? undefined : result.filePaths[0];
  },
  chooseSaveLocation: async (suggestedTitle) => {
    const parent = window();
    const options = {
      filters: FILTERS,
      ...(suggestedTitle ? { defaultPath: suggestedTitle } : {}),
    };
    const result = parent
      ? await dialog.showSaveDialog(parent, options)
      : await dialog.showSaveDialog(options);
    return result.canceled ? undefined : result.filePath;
  },
});
