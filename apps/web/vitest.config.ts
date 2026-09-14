import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    // Vitest uses this config file instead of vite.config.ts, so the __BUILD_DATE__ global
    // (rendered by BuildInfo) needs to be duplicated here too, same as the fs.allow note below.
    __BUILD_DATE__: JSON.stringify("00000000"),
  },
  server: {
    fs: {
      // Vitest uses this config file instead of vite.config.ts, so the same sibling-repo
      // allowance (010-docs-and-blog, research.md Decision 5) needs to be duplicated here — it's
      // needed by `npm test`/`npm run coverage` too, not only `npm run dev`.
      allow: ["../../../specs", "../../../blog", "."],
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/**/*.test.{ts,tsx}"],
      thresholds: {
        lines: 70,
        branches: 70,
        functions: 70,
        statements: 70,
      },
    },
  },
});
