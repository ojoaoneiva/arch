import { resolve } from "node:path";
import { defineConfig } from "electron-vite";

// Workspace packages (@grafita/*) are TypeScript sources: bundle them; externalize the rest.
const externalizeDeps = { exclude: ["@grafita/core", "@grafita/store"] };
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
    build: { rolldownOptions: { input: entry("src/renderer/index.html") } },
  },
});

// electron-vite only reads a default export.
export { config as default };
