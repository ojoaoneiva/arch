import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/*/src/**/*.test.ts",
      "packages/*/src/**/*.test.tsx",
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
        "packages/ui/src/**/*.ts",
        "packages/ui/src/**/*.tsx",
      ],
      exclude: [
        "**/*.test.ts",
        "**/*.test.tsx",
        "**/*.stories.tsx",
        "**/index.ts",
        "**/testing/**",
      ],
      thresholds: {
        "packages/core/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/store/src/**": { lines: 90, functions: 90, branches: 75, statements: 90 },
        "packages/ui/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
      },
    },
  },
});
