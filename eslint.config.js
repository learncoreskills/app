import js from "@eslint/js";
import tseslint from "typescript-eslint";

import noMissingFrenchTranslation from "./apps/web/eslint-rules/no-missing-french-translation.js";

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // contracts/missing-translation-lint.contract.md: catches a new/modified interface string
    // added without a real French translation (FR-006/SC-003), scoped to the translation table
    // itself and run automatically as part of `eslint .` / `validate-before-commit`.
    files: ["apps/web/src/i18n/strings.ts"],
    plugins: {
      "learn-core-skills": { rules: { "no-missing-french-translation": noMissingFrenchTranslation } },
    },
    rules: { "learn-core-skills/no-missing-french-translation": "error" },
  },
  {
    ignores: ["**/dist/**", "**/node_modules/**"],
  },
);
