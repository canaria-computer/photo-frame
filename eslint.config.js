import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import { importX } from "eslint-plugin-import-x";
import { qwikEslint9Plugin } from "eslint-plugin-qwik";
import globals from "globals";
import tseslint from "typescript-eslint";

const ignores = [
  "**/*.log",
  "**/.DS_Store",
  "**/*.",
  ".vscode/settings.json",
  "**/.history",
  "**/.yarn",
  "**/bazel-*",
  "**/bazel-bin",
  "**/bazel-out",
  "**/bazel-qwik",
  "**/bazel-testlogs",
  "**/dist",
  "**/dist-dev",
  "**/lib",
  "**/lib-types",
  "**/etc",
  "**/external",
  "**/node_modules",
  "**/temp",
  "**/tmp/**",
  "**/.qwik/**",
  "**/tsc-out",
  "**/tsdoc-metadata.json",
  "**/target",
  "**/output",
  "**/rollup.config.js",
  "**/build",
  "**/.cache",
  "**/.vscode",
  "**/.rollup.cache",
  "**/tsconfig.tsbuildinfo",
  "**/vite.config.ts",
  "**/*.spec.tsx",
  "**/*.spec.ts",
  "**/.netlify",
  "**/pnpm-lock.yaml",
  "**/package-lock.json",
  "**/yarn.lock",
  "**/server",
  "eslint.config.js",
];

export default defineConfig(
  globalIgnores(ignores),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    name: "project/qwik",
    files: ["src/**/*.{ts,tsx}"],
    extends: [qwikEslint9Plugin.configs.strict],
  },
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    name: "project/base",
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
        ...globals.serviceworker,
      },
      parserOptions: {
        projectService: { allowDefaultProject: ["*.config.ts"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      "import-x/resolver-next": [
        createTypeScriptImportResolver({ alwaysTryTypes: true }),
      ],
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
    rules: {
      "import-x/no-default-export": "error",
      "import-x/no-named-as-default-member": "off",
      "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "import-x/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            ["parent", "sibling", "index"],
            "type",
          ],
          pathGroups: [{ pattern: "~/**", group: "internal" }],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "sort-imports": [
        "error",
        {
          ignoreCase: false,
          ignoreDeclarationSort: true,
          ignoreMemberSort: false,
          memberSyntaxSortOrder: ["none", "all", "multiple", "single"],
          allowSeparatedGroups: true,
        },
      ],
      quotes: ["error", "double", { avoidEscape: true }],
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/array-type": ["error", { default: "array-simple" }],
      "@typescript-eslint/consistent-indexed-object-style": ["error", "record"],
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
      ],
      "@typescript-eslint/method-signature-style": ["error", "property"],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "typeLike", format: ["PascalCase"] },
        {
          selector: "variable",
          modifiers: ["const"],
          format: ["camelCase", "PascalCase", "UPPER_CASE"],
        },
      ],
      "func-style": ["error", "declaration", { allowArrowFunctions: true }],
      "prefer-template": "error",
      "object-shorthand": ["error", "always"],
      eqeqeq: ["error", "always"],
      curly: ["error", "all"],
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message:
            "enum ではなく as const オブジェクトまたは union 型を使用します。",
        },
        {
          selector:
            "JSXOpeningElement[name.name=/^[a-z]/] > JSXAttribute[name.name=/^on[A-Z][A-Za-z]*$/]",
          message:
            "Qwik のイベントハンドラは onClick$ のように $ 接尾辞を付けます。",
        },
        {
          selector: "JSXOpeningElement[name.name='Resource']",
          message:
            "v2 では <Resource> ではなく async useComputed$ と <Pending>/<Catch> を使用します。",
        },
        {
          selector: "TryStatement",
          message:
            "Use Promise .catch() for error handling and .finally() for cleanup.",
        },
        {
          selector: "JSXAttribute[name.name=/^aria-/]",
          message:
            "No ARIA is better than Bad ARIA。aria-* 属性の JSX/TSX への直接記述は禁止します。どうしても必要な場合だけ、該当行の直前の行に /* eslint-disable-next-line no-restricted-syntax -- その属性が必要な理由 */ コメントを書き、その行だけ除外します。",
        },
        {
          selector:
            "JSXOpeningElement:has(JSXAttribute[name.name='aria-label']):not(:has(JSXAttribute[name.name='data-aria-label-use-allow']))",
          message:
            "aria-label を使う場合は、同じ JSX 要素への data-aria-label-use-allow 属性が必須です。除外コメントと許可属性の両方がある場合だけ通せます。要素は複数行にして aria-label を属性だけの行に置きます。",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message: "Qwik プロジェクトで react を直接 import しません。",
            },
            {
              name: "@builder.io/qwik",
              message: "v2 では @qwik.dev/core を使用します。",
            },
            {
              name: "@builder.io/qwik-city",
              message: "v2 では @qwik.dev/router を使用します。",
            },
            {
              name: "@qwik.dev/core",
              importNames: ["useResource$", "Resource"],
              message: "非推奨API。async useComputed$ を使用します。",
            },
            {
              name: "clsx",
              message: "class 属性へのオブジェクト/配列指定を使用します。",
            },
            {
              name: "classnames",
              message: "class 属性へのオブジェクト/配列指定を使用します。",
            },
          ],
          patterns: [
            {
              group: ["../*", "../**"],
              message: "親ディレクトリ参照ではなく ~/ エイリアスを使用します。",
            },
          ],
        },
      ],
    },
  },
  {
    name: "project/qwik-routes",
    files: [
      "src/routes/**/{index,layout,404}.tsx",
      "tests/routes/**/{index,layout}.tsx",
      "src/root.tsx",
      "src/entry.*.tsx",
      "*.config.ts",
    ],
    rules: { "import-x/no-default-export": "off" },
  },
  {
    name: "project/config-files",
    files: ["*.config.ts"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    name: "project/qwik",
    files: ["src/**/*.{ts,tsx}"],
    extends: [qwikEslint9Plugin.configs.strict],
    rules: {
      "qwik/no-use-visible-task": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "prefer-const": "error",
    },
  },
  {
    name: "project/ci-scripts",
    files: ["scripts/**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
);
