import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import { useTranslation } from "@web-i18n/useTranslation.js";

import { setUiTranslation, type UiTranslation } from "../src/translation.js";

// The scenes take their chrome text from the host app's table; tests use the real one.
setUiTranslation(useTranslation as unknown as () => UiTranslation);

afterEach(() => {
  cleanup();
});
