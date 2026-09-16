import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    // Vitest uses this config file instead of vite.config.ts, so the __BUILD_DATE__ global
    // (rendered by BuildInfo) needs to be duplicated here too, same as the fs.allow note below.
    __BUILD_DATE__: JSON.stringify("00000000"),
  },
  server: {
    fs: {
      // 029-independent-deployment: apps/web no longer inlines specs/blog content at build time
      // (that coupling is removed by this feature), but its test-only @learncoreskills/subject-math
      // devDependency (mixedSession.test.ts et al., needed for parity coverage against the real
      // mathematics subject) is a file: dependency outside this project's own root.
      allow: ["../../../subjects", "."],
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
