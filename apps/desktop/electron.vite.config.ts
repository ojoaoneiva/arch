import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "electron-vite";

// Main and preload are bundled whole (workspace sources, zod, OpenSKP): the packaged app then
// needs no node_modules, only Electron and Node built-ins (M4.10).
const externalizeDeps = false;
const entry = (path: string): string => resolve(import.meta.dirname, path);

export const config = defineConfig({
  main: {
    build: { externalizeDeps, rolldownOptions: { input: entry("src/main/index.ts") } },
  },
  preload: {
    build: {
      externalizeDeps,
      rolldownOptions: {
        input: entry("src/preload/index.ts"),
        // Sandboxed preloads must be CommonJS.
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
  renderer: {
    root: entry("src/renderer"),
    plugins: [tailwindcss()],
    build: {
      rolldownOptions: { input: entry("src/renderer/index.html") },
      // Icons stay files on app://: the page CSP allows no data: images.
      assetsInlineLimit: 0,
    },
  },
});

// electron-vite only reads a default export.
export { config as default };
