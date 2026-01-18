import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import {defineConfig, globalIgnores} from "eslint/config";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import importPlugin from "eslint-plugin-import";
import tsParser from "@typescript-eslint/parser";
import prettier from "eslint-plugin-prettier/recommended";

export default defineConfig([
  globalIgnores(["dist", "build"]),

  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],

    plugins: {
      "simple-import-sort": simpleImportSort,
      import: importPlugin,
    },

    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parser: tsParser,
    },

    rules: {
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            // React imports
            ["^react"],
            // External packages
            ["^@?\\w"],
            // SVG imports
            ["^.+\\.svg$"],
            // Image imports
            ["^.+\\.(webp|jpeg|jpg|png)$"],
            // Internal packages and relative imports
            ["^@/", "^\\."],
            // Type imports from external packages
            ["^@?\\w.*\\u0000$"],
            // Type imports from internal packages
            ["^@/.*\\u0000$", "^\\..*\\u0000$"],
            // Side effect imports
            ["^\\u0000"],
          ],
        },
      ],

      "simple-import-sort/exports": "error",

      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^_",
          argsIgnorePattern: "^_",
        },
      ],

      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          disallowTypeAnnotations: false,
          fixStyle: "separate-type-imports",
        },
      ],

      "import/newline-after-import": "error",
      "import/first": "error",
    },
  },

  prettier,
]);
