import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    // Vitest uses this config file instead of vite.config.ts, so the __BUILD_DATE__ global
    // (rendered by BuildInfo) needs to be duplicated here too.
    __BUILD_DATE__: JSON.stringify("00000000"),
  },
  server: {
    fs: {
      // Vitest uses this config file instead of vite.config.ts (see above), so the
      // server.fs.allow stopgap for sibling-repo markdown (import.meta.glob in
      // loadNarrativeDocs.ts/loadSpecs.ts — see vite.config.ts's own comment on this same entry)
      // needs to be duplicated here too, or docs content fails to collect under test.
      // 029-independent-deployment (T048): the `blog` entry is removed — loadBlog.ts fetches
      // /blog/index.json at runtime now (US3), no longer globbing ../../../blog under test either.
      allow: ["../../../specs", "."],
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
