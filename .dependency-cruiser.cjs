/** Layer rules from docs/03-architecture.md. Paths match packages/<name>/ anywhere (fixtures too). */
const pkg = (name) => `(^|/)packages/${name}/`;
const forbidLayer = (from, to, why) => ({
  name: `${from}-not-to-${to.join("-")}`,
  severity: "error",
  comment: why,
  from: { path: pkg(from) },
  to: { path: `(^|/)packages/(${to.join("|")})/` },
});
module.exports = {
  forbidden: [
    {
      name: "core-no-ui-or-runtime",
      severity: "error",
      comment: "core is pure TypeScript: no react, three, konva, electron or DOM libs (rule 1).",
      from: { path: pkg("core") },
      to: {
        path: "(^|/)node_modules/(react|react-dom|three|konva|electron)(/|$)|^(react|react-dom|three|konva|electron)$",
      },
    },
    {
      name: "core-no-unresolved-runtime",
      severity: "error",
      from: { path: pkg("core") },
      to: { couldNotResolve: true, path: "^(react|react-dom|three|konva|electron)" },
    },
    forbidLayer(
      "core",
      ["geometry", "views", "render2d", "render3d", "interop", "rules", "i18n", "ui"],
      "core depends on nothing.",
    ),
    forbidLayer(
      "geometry",
      ["views", "render2d", "render3d", "interop", "rules", "ui"],
      "geometry depends only on core.",
    ),
    forbidLayer(
      "views",
      ["render2d", "render3d", "interop", "rules", "ui"],
      "views depends on core and geometry.",
    ),
    forbidLayer(
      "render2d",
      ["render3d", "interop", "rules", "store", "ui"],
      "render2d draws view primitives: core and views only.",
    ),
    forbidLayer(
      "interop",
      ["views", "render2d", "render3d", "rules", "ui"],
      "interop depends on core (and geometry).",
    ),
    forbidLayer(
      "rules",
      ["geometry", "views", "render2d", "render3d", "interop", "ui"],
      "rules depends on core.",
    ),
    forbidLayer(
      "store",
      ["geometry", "views", "render2d", "render3d", "interop", "rules", "ui"],
      "store depends only on core.",
    ),
    forbidLayer("core", ["store"], "core never knows how it is stored."),
    forbidLayer(
      "content",
      [
        "core",
        "geometry",
        "views",
        "render2d",
        "render3d",
        "interop",
        "rules",
        "store",
        "i18n",
        "ui",
      ],
      "content (the library's catalog) depends on nothing.",
    ),
    forbidLayer("core", ["content"], "core keeps catalog ids as plain strings (ADR-062)."),
    {
      name: "nobody-depends-on-apps",
      severity: "error",
      from: { path: pkg("[^/]+") },
      to: { path: "(^|/)apps/" },
    },
    {
      name: "no-reaching-into-other-packages",
      severity: "error",
      comment:
        "Import another package only through its public API (@grafita/<name>, src/index.ts).",
      from: { path: "(^|/)packages/([^/]+)/" },
      to: {
        path: "(^|/)packages/[^/]+/",
        pathNot: ["(^|/)packages/$2/", "(^|/)packages/[^/]+/src/index\\.ts$"],
      },
    },
    {
      name: "renderer-no-node-or-electron",
      severity: "error",
      comment:
        "The renderer is sandboxed web code: no Node.js built-ins, no electron (SEC-11, SEC-13).",
      from: { path: "(^|/)apps/[^/]+/src/renderer/" },
      to: { dependencyTypes: ["core"] },
    },
    {
      name: "renderer-no-electron-package",
      severity: "error",
      from: { path: "(^|/)apps/[^/]+/src/renderer/" },
      to: { path: "(^|/)node_modules/electron/|^electron$" },
    },
    {
      name: "processes-stay-apart",
      severity: "error",
      comment: "main, preload and renderer share code only through src/contract.",
      from: { path: "(^|/)apps/[^/]+/src/(main|preload|renderer)/" },
      to: {
        path: "(^|/)apps/[^/]+/src/(main|preload|renderer)/",
        pathNot: "(^|/)apps/[^/]+/src/$2/",
      },
    },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "\\.test\\.ts$" },
  },
};
