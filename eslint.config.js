import js from "@eslint/js";
import i18next from "eslint-plugin-i18next";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules",
      "**/dist",
      "**/coverage",
      "spikes",
      "tooling/fixtures",
      "**/*.cjs",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.ts"],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-syntax": [
        "error",
        { selector: "ExportDefaultDeclaration", message: "Use named exports." },
        { selector: "CallExpression[callee.name='eval']", message: "eval is forbidden (SEC)." },
        {
          selector: "NewExpression[callee.name='Function']",
          message: "new Function is forbidden (SEC).",
        },
      ],
    },
  },
  {
    files: ["packages/ui/**/*.tsx", "apps/**/*.tsx"],
    languageOptions: { parser: tseslint.parser },
    plugins: { i18next },
    rules: { "i18next/no-literal-string": ["error", { mode: "jsx-only" }] },
  },
  {
    files: ["tooling/**/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
  {
    files: ["vitest.config.ts"],
    rules: { "no-restricted-syntax": "off" },
  },
);
