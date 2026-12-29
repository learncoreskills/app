// Review-only dev config: serves the locally built maths subject at /subjects/* straight from
// subjects/mathematics/dist, ahead of Vite's own middleware (which refuses to import public files).
// Run:  npx vite --config vite.review.config.ts --port 5180
import { createReadStream, existsSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, mergeConfig, type ConfigEnv, type UserConfig } from "vite";

import base from "./vite.config.ts";

const here = dirname(fileURLToPath(import.meta.url));
const subject = resolve(here, "../../../subjects/mathematics");
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };

export default defineConfig((env: ConfigEnv) =>
  mergeConfig((base as unknown as (e: ConfigEnv) => UserConfig)(env), {
    server: { fs: { allow: [resolve(here, "../.."), resolve(here, "../../../specs")] } },
    plugins: [
      {
        name: "serve-built-subjects",
        configureServer(server) {
          server.middlewares.use("/subjects", (req, res, next) => {
            const path = (req.url ?? "/").split("?")[0]!;
            const file = path === "/index.json" ? join(subject, "dist-subjects-index/index.json") : path.startsWith("/mathematics/") ? join(subject, "dist", path.slice("/mathematics/".length)) : "";
            if (file === "" || !existsSync(file)) return next();
            res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
            res.setHeader("Cache-Control", "no-store");
            createReadStream(file).pipe(res);
          });
        },
      },
    ],
  }),
);
