import { defineConfig } from "vitest/config";

// Performance budgets run alone, one file at a time, so other tests do not skew the timings.
export default defineConfig({
  test: {
    include: ["tooling/benchmarks/**/*.bench.ts"],
    fileParallelism: false,
    testTimeout: 120_000,
  },
});
