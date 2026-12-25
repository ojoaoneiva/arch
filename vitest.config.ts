import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/*/src/**/*.test.{ts,tsx}",
      "apps/*/src/**/*.test.{ts,tsx}",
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
        "packages/content/src/**/*.ts",
        "packages/store/src/**/*.ts",
        "packages/ui/src/**/*.{ts,tsx}",
        "apps/desktop/src/main/**/*.ts",
        "apps/desktop/src/packaging/**/*.ts",
        "apps/desktop/src/renderer/commands/**/*.ts",
        "apps/desktop/src/renderer/editor/**/*.ts",
        "apps/desktop/src/renderer/layout/panel-boundary.tsx",
        "packages/geometry/src/**/*.ts",
        "packages/views/src/**/*.ts",
        "packages/render2d/src/**/*.ts",
        "packages/render3d/src/**/*.ts",
        "packages/interop/src/**/*.ts",
      ],
      // Electron-bound glue and WebGL (needs a GPU) are covered by the Playwright E2E suite.
      exclude: [
        "**/*.test.{ts,tsx}",
        "packages/render2d/src/webgl/**",
        "packages/render3d/src/webgl/**",
        // WebGPU path tracing (M5C.7): needs a GPU adapter, which CI lacks; the scene it traces
        // is tested in photo-scene.test.ts.
        "packages/render3d/src/photoreal/path-trace.ts",
        // The realistic render (M5C.16) draws on the GPU (WebGPU or WebGL 2), which CI lacks; its
        // geometry, textures, grass and tree placement are tested in realistic/*.test.ts.
        "packages/render3d/src/realistic/gpu/**",
        // The live realistic view (M7.3) draws on the GPU too; its pure parts (quality, batches)
        // are tested in live/live.test.ts and the navigation in navigation/*.test.ts.
        "packages/render3d/src/live/gpu/**",
        // The library's models and materials on the GPU (M8); their placement, variation and
        // levels of detail are tested in library/model-instances.test.ts.
        "packages/render3d/src/library/gpu/**",
        "**/*.stories.tsx",
        "**/index.ts",
        "**/testing/**",
        "apps/desktop/src/main/window.ts",
        "apps/desktop/src/main/project/electron-dialogs.ts",
        "apps/desktop/src/main/exchange/exchange-dialogs.ts",
        // Worker entry: wiring only (decodeDxf and readDxf are tested in interop).
        "apps/desktop/src/main/exchange/dxf-worker.ts",
        // Worker entry: wiring only (readSkp and writeSkp are tested in interop).
        "apps/desktop/src/main/exchange/skp-worker.ts",
        // Worker entry: wiring only (readGlb is tested in interop).
        "apps/desktop/src/main/exchange/glb-worker.ts",
        // Reads the author's local corpus; skipped elsewhere.
        "packages/interop/src/dxf/dxf-corpus.test.ts",
        "apps/desktop/src/main/security/serve-renderer.ts",
        // React hook glue: covered by the layout E2E (keyboard shortcuts).
        "apps/desktop/src/renderer/commands/use-command-line.ts",
      ],
      thresholds: {
        "packages/core/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/store/src/**": { lines: 90, functions: 90, branches: 75, statements: 90 },
        "apps/desktop/src/**": { lines: 90, functions: 90, branches: 85, statements: 90 },
        "packages/ui/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "packages/{content,geometry,views,render2d,render3d,interop}/src/**": {
          lines: 90,
          functions: 90,
          branches: 90,
          statements: 90,
        },
      },
    },
  },
});
