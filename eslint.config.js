import js from "@eslint/js";
import i18next from "eslint-plugin-i18next";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules",
      "**/dist",
      "**/coverage",
      "**/out",
      "**/test-results",
      "**/storybook-static",
      "spikes",
      "tooling/fixtures",
      ".cache",
      "**/*.cjs",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["packages/ui/src/component.tsx", "apps/desktop/src/component.tsx"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"] },
        { selector: "function", format: ["camelCase", "PascalCase"] },
      ],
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
    // Size and readability limits (doc 09 section 3.1). Raise only with a justified disable comment.
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 50, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],
      "max-nested-callbacks": ["error", 4],
      "no-nested-ternary": "error",
      "no-else-return": ["error", { allowElseIf: false }],
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "no-param-reassign": ["error", { props: true }],
    },
  },
  {
    // Tests read as specifications: long describe blocks are fine, files still bounded.
    files: ["**/*.test.ts", "**/*.test.tsx", "**/*.bench.ts", "**/testing/**/*.ts"],
    rules: {
      "max-lines": ["error", { max: 500, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": "off",
      "max-nested-callbacks": "off",
    },
  },
  {
    // Rule 1: domain packages never touch the browser, even though DOM types are available
    // to the whole monorepo (packages/ui needs them).
    files: ["packages/{core,geometry,views,store,interop,rules,i18n}/src/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        ...["window", "document", "navigator", "localStorage", "sessionStorage", "location"].map(
          (name) => ({ name, message: "Domain packages must not use browser globals (rule 1)." }),
        ),
      ],
    },
  },
  {
    files: ["packages/ui/**/*.tsx", "apps/**/*.tsx"],
    ignores: ["**/*.test.tsx", "**/*.stories.tsx"],
    languageOptions: { parser: tseslint.parser },
    plugins: { i18next },
    rules: {
      // Rule 6: text the user sees comes from i18n. Identifiers (ids, values, keys) are not text.
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: [
              "alt",
              "aria-label",
              "aria-description",
              "placeholder",
              "title",
              "label",
              "content",
              "message",
              "retryLabel",
              "hint",
            ],
          },
          callees: { exclude: ["t", "action", "button"] },
          "object-properties": { exclude: ["value", "id"] },
        },
      ],
    },
  },
  {
    files: ["tooling/**/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
  {
    files: ["vitest.config.ts", "vitest.bench.config.ts", "**/*.config.ts"],
    rules: { "no-restricted-syntax": "off" },
  },
);
