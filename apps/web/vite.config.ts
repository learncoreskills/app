import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** 099 US2: writes the list of the app's own files, and a build id made from it, into `sw.js`. */
function offlineShell(): Plugin {
  return {
    name: "offline-shell",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const worker = bundle["sw.js"];
      if (worker?.type !== "chunk") throw new Error("sw.js was not built");
      // Old-format fonts are left out: every browser with a service worker reads woff2.
      const files = Object.keys(bundle)
        .filter((name) => name !== "sw.js" && name !== "index.html" && !name.endsWith(".woff") && !name.endsWith(".map"))
        .map((name) => `/${name}`)
        .sort();
      // The page itself is `/`: the host redirects `/index.html`, and a redirected copy cannot answer a navigation.
      files.unshift("/");
      const html = bundle["index.html"];
      const build = createHash("sha256")
        .update(files.join("\n"))
        .update(html?.type === "asset" ? html.source : "")
        .digest("hex")
        .slice(0, 12);
      worker.code = `const __SHELL_FILES__=${JSON.stringify(files)};const __SHELL_BUILD__=${JSON.stringify(build)};\n${worker.code}`;
    },
  };
}

// Built output is pushed to the public learncoreskills/distrib repo (this repo, learncoreskills/app,
// stays private) and served from the custom domain https://learncoreskills.com/ (via the CNAME
// file the deploy workflow writes into learncoreskills/distrib) — a custom domain serves from the
// site root regardless of the repo name, so base is "/" in every mode, not "/distrib/". Only use
// a "/<repo>/" base if this ever moves back to the default github.io/<repo>/ URL instead.
export default defineConfig(() => ({
  base: "/",
  build: {
    rollupOptions: {
      input: { main: here("./index.html"), sw: here("./src/offline/sw.ts") },
      output: {
        entryFileNames: (chunk: { name: string }) => (chunk.name === "sw" ? "sw.js" : "assets/[name]-[hash].js"),
      },
    },
  },
  define: {
    // Rendered in the footer so a deployed build can be traced back to when it was built.
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10).replace(/-/g, "")),
  },
  plugins: [
    react(),
    offlineShell(),
    {
      name: "spa-fallback",
      configResolved() {},
      apply: "serve",
      async resolveId() {
        return null;
      },
      async transform() {
        return null;
      },
      configureServer(server) {
        return () => {
          server.middlewares.use((req: IncomingMessage, res, next) => {
            if (
              req.method === "GET" &&
              req.url &&
              !req.url.includes(".") &&
              !req.url.startsWith("/node_modules")
            ) {
              req.url = "/";
            }
            next();
          });
        };
      },
    },
  ],
  server: {
    fs: {
      // 010-docs-and-blog originally bundled markdown straight from the sibling specs/blog repos
      // via import.meta.glob; the dev server (and vitest, which reuses this config) needed
      // explicit permission to serve files outside its own project root.
      //
      // 029-independent-deployment (T048): the `blog` entry is removed now that loadBlog.ts
      // fetches /blog/index.json at runtime instead of import.meta.glob-ing ../../../blog at
      // build time (US3). `specs` stays — loadSpecs.ts still globs ../../../specs/specs/{domain,feature}/*/
      // spec.md and tasks.md for the spec-status feature tracker (out of this feature's scope,
      // per spec.md Assumptions/plan.md). loadNarrativeDocs.ts (US4, T054/T056) no longer needs
      // it: product/architecture docs are now fetched at runtime from /docs/index.json instead of
      // import.meta.glob-ing ../../../specs/docs/*.
      allow: ["../../../specs", "."],
    },
  },
  optimizeDeps: {
    exclude: [
      "@learncoreskills/competency-model",
      "@learncoreskills/plugin-engine",
      "@learncoreskills/mastery-engine",
      "@learncoreskills/subject-contract",
      "@learncoreskills/profiles",
    ],
  },
}));
