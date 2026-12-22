/** The main window: hardened preferences, our own title bar (doc 08), shown when ready. */
import { BrowserWindow } from "electron";
import { secureWebPreferences } from "./security/web-preferences.ts";

export const createMainWindow = (preloadPath: string, entryUrl: string): BrowserWindow => {
  const window = new BrowserWindow({
    width: 1440,
    height: 810,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: "#fdfdfd",
    webPreferences: secureWebPreferences(preloadPath),
  });
  window.once("ready-to-show", () => {
    window.show();
  });
  void window.loadURL(entryUrl);
  return window;
};
