import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Scene tests render against the host app's real translation table (the scenes read their chrome text
// from it through setUiTranslation), so tests alias it in; it is not a runtime dependency.
const webI18n = new URL("../../../apps/web/src/i18n", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

export default defineConfig({
  resolve: { alias: [{ find: "@web-i18n", replacement: webI18n }] },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    testTimeout: 60000,
    coverage: {
      provider: "v8",
      // Under target warns, never fails.
      reporter: ["text", "html", [fileURLToPath(new URL("../../../coverage-warn.cjs", import.meta.url)), { min: { lines: 95, branches: 95, functions: 95, statements: 95 } }]],
      include: ["src/**/*.ts"],
    },
  },
});
