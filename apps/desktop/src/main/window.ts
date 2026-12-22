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
    backgroundColor: "#f4f5f5",
    // Our own title bar (doc 08); Windows draws its native buttons over it.
    titleBarStyle: "hidden",
    titleBarOverlay: { color: "#f4f5f5", symbolColor: "#2a3231", height: 32 },
    webPreferences: secureWebPreferences(preloadPath),
  });
  window.once("ready-to-show", () => {
    window.show();
  });
  void window.loadURL(entryUrl);
  return window;
};
