import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

interface ServerRequest {
  method?: string;
  url?: string;
}

// Built output is pushed to the public learncoreskills/distrib repo (this repo, learncoreskills/app,
// stays private) and served from the custom domain https://learncoreskills.com/ (via the CNAME
// file the deploy workflow writes into learncoreskills/distrib) — a custom domain serves from the
// site root regardless of the repo name, so base is "/" in every mode, not "/distrib/". Only use
// a "/<repo>/" base if this ever moves back to the default github.io/<repo>/ URL instead.
export default defineConfig(() => ({
  base: "/",
  define: {
    // Rendered in the footer so a deployed build can be traced back to when it was built.
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10).replace(/-/g, "")),
  },
  plugins: [
    react(),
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
          server.middlewares.use((req: ServerRequest, res, next) => {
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
      // 010-docs-and-blog bundles markdown straight from the sibling specs/blog repos via
      // import.meta.glob; the dev server needs explicit permission to serve files outside its
      // own project root (production `vite build` isn't subject to this — see research.md
      // Decision 5).
      allow: ["../../../specs", "../../../blog", "."],
    },
  },
  optimizeDeps: {
    exclude: [
      "@learncoreskills/competency-model",
      "@learncoreskills/plugin-engine",
      "@learncoreskills/mastery-engine",
      "@learncoreskills/mental-addition",
      "@learncoreskills/profiles",
    ],
  },
}));
