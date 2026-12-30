import { fileURLToPath } from "node:url";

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
      // server.fs.allow stopgap for sibling-repo markdown (import.meta.glob in loadSpecs.ts —
      // see vite.config.ts's own comment on this same entry) needs to be duplicated here too, or
      // the spec-status feature tracker fails to collect content under test.
      // 029-independent-deployment (T048): the `blog` entry is removed — loadBlog.ts fetches
      // /blog/index.json at runtime now (US3), no longer globbing ../../../blog under test either.
      // (T056): loadNarrativeDocs.ts likewise no longer globs ../../../specs/docs/* — it fetches
      // /docs/index.json at runtime now (US4). Only loadSpecs.ts still needs this entry.
      allow: ["../../../specs", "."],
    },
  },
  resolve: {
    alias: [
      {
        // The vendored subject-math tarball ships its exercise packages as npm *workspaces*
        // (packages/*), which `npm install` of a tarball never links — so its src/*.ts bare imports
        // of them can't resolve from node_modules. Point each straight at its source inside the
        // tarball (tests only; the browser loads the built dist/subject-math.js at runtime).
        find: /^@learncoreskills\/((?:baseline|mental|number-sense|place-value|syllabus-content|template)-[a-z0-9-]+)$/,
        replacement: `${new URL("../../node_modules/@learncoreskills/subject-math/packages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")}$1/src/index.ts`,
      },
      {
        // topic-kit is a workspace of the tarball too (mirrors tsconfig.json's path).
        find: /^@learncoreskills\/topic-kit$/,
        replacement: new URL("../../node_modules/@learncoreskills/subject-math/packages/topic-kit/src/index.ts", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
      },
    ],
  },
  test: {
    // Test workers load the whole subject and content index; the CI runner's default heap is too small.
    execArgv: ["--max-old-space-size=4096"],
    // Keep transformed modules on disk between runs: transform was ~34% of tracked time on every run.
    experimental: { fsModuleCache: true },
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    testTimeout: 60000,
    // The session-playing tests (full 10-question runs through jsdom) are CPU-heavy; a worker per core starves
    // them into timeouts ("Question 1 of 10" never appears) and, on Windows, into dead worker forks
    // ("write UNKNOWN"). Fewer parallel files trades a slower suite for a stable one.
    maxWorkers: process.env.CI ? 2 : "50%",
    server: {
      deps: {
        // @learncoreskills/subject-math (vendor/*.tgz, per its own README's vendoring
        // instructions) is a packed npm package under node_modules, not a workspace symlink like
        // every other @learncoreskills/* dep — Vitest's default externalization heuristic loads
        // real node_modules packages via plain Node resolution to save time. But its build
        // externalizes the framework's own contract packages (vite.config.ts's rollupOptions) as
        // bare re-exports back into this workspace's TS source (`main: "./src/index.ts"`), whose
        // own relative ".js" imports resolve to sibling ".ts" files — a TS/Vite-only resolution
        // trick plain Node import() doesn't support. Inlining forces Vite's transform pipeline
        // (which does support it) for this one package instead.
        inline: [/@learncoreskills\/subject-math/],
      },
    },
    coverage: {
      provider: "v8",
      // Under target warns, never fails.
      reporter: ["text", "html", [fileURLToPath(new URL("../../coverage-warn.cjs", import.meta.url)), { min: { lines: 70, branches: 70, functions: 70, statements: 70 } }]],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/**/*.test.{ts,tsx}"],
    },
  },
});
