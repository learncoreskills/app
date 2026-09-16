import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    // Vitest uses this config file instead of vite.config.ts, so the __BUILD_DATE__ global
    // (rendered by BuildInfo) needs to be duplicated here too.
    __BUILD_DATE__: JSON.stringify("00000000"),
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
