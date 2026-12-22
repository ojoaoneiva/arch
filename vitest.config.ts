import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/*/src/**/*.test.ts",
      "packages/*/src/**/*.test.tsx",
      "apps/*/src/**/*.test.ts",
      "tooling/**/*.test.ts",
    ],
    passWithNoTests: true,
    // Shells may export NODE_ENV=production, which loads React's production build (no act()).
    env: { NODE_ENV: "test" },
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: [
        "packages/core/src/**/*.ts",
        "packages/store/src/**/*.ts",
        "packages/geometry/src/**/*.ts",
        "packages/views/src/**/*.ts",
        "packages/render2d/src/**/*.ts",
        "packages/ui/src/**/*.ts",
        "packages/ui/src/**/*.tsx",
        "apps/desktop/src/main/**/*.ts",
        "apps/desktop/src/packaging/**/*.ts",
      ],
      // Electron-bound glue and WebGL (needs a GPU) are covered by the Playwright E2E suite.
      exclude: [
        "**/*.test.ts",
        "**/*.test.tsx",
        "**/*.stories.tsx",
        "**/index.ts",
        "**/testing/**",
        "packages/render2d/src/webgl/**",
        "apps/desktop/src/main/window.ts",
        "apps/desktop/src/main/project/electron-dialogs.ts",
        "apps/desktop/src/main/security/serve-renderer.ts",
      ],
      thresholds: {
        "packages/core/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/store/src/**": { lines: 90, functions: 90, branches: 75, statements: 90 },
        "apps/desktop/src/**": { lines: 90, functions: 90, branches: 85, statements: 90 },
        "packages/ui/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/{geometry,views,render2d}/src/**": {
          lines: 90,
          functions: 90,
          branches: 90,
          statements: 90,
        },
      },
    },
  },
});
