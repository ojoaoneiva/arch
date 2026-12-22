import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "electron-vite";

// Workspace packages (@grafita/*) are TypeScript sources: bundle them; externalize the rest.
const externalizeDeps = { exclude: ["@grafita/core", "@grafita/store", "@grafita/interop"] };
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
