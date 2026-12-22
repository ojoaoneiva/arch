/// <reference lib="dom" />
/** Renderer entry (M0-B6): picks the platform; the interface itself arrives in M0-B7. */
import { browserPlatform } from "./platform/browser-platform.ts";
import { electronPlatform } from "./platform/electron-platform.ts";

export const platform = electronPlatform() ?? browserPlatform();
document.documentElement.dataset["ready"] = "true";
