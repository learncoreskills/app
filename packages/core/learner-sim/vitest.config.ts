import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      // Under target warns, never fails.
      reporter: ["text", "html", [fileURLToPath(new URL("../../../coverage-warn.cjs", import.meta.url)), { min: { lines: 95, branches: 85, functions: 95, statements: 95 } }]],
      include: ["src/**/*.ts"],
    },
  },
});
