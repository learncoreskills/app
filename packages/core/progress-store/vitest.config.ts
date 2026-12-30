import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      // Under target warns, never fails.
      reporter: ["text", "html", [fileURLToPath(new URL("../../../coverage-warn.cjs", import.meta.url)), { min: { lines: 95, branches: 95, functions: 95, statements: 95 } }]],
      include: ["src/**/*.ts"],
    },
  },
});
