import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "tooling/**/*.test.ts"],
    passWithNoTests: true,
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: [
        "packages/core/src/**/*.ts",
        "packages/store/src/**/*.ts",
        "packages/geometry/src/**/*.ts",
        "packages/views/src/**/*.ts",
        "packages/render2d/src/**/*.ts",
      ],
      // WebGL glue needs a GPU: covered by the Electron E2E suite.
      exclude: ["**/*.test.ts", "**/index.ts", "**/testing/**", "packages/render2d/src/webgl/**"],
      thresholds: {
        "packages/core/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/store/src/**": { lines: 90, functions: 90, branches: 75, statements: 90 },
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
