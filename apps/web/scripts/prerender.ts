/**
 * Post-`vite build` prerender step (research.md Decision 1, plan.md Project Structure). Run as
 * `node scripts/prerender.ts` after `vite build` (see package.json's "build" script).
 *
 * `src/content/index.ts` (and everything under `src/seo/` that imports it transitively) still uses
 * `import.meta.glob` for the docs pipeline (loadSpecs.ts/loadNarrativeDocs.ts, US4 — blog's own
 * equivalent was replaced by a runtime fetch in 029-independent-deployment US3), a Vite-only
 * syntax plain Node cannot resolve on its own. So rather than importing `prerenderEntry.ts`
 * directly under Node, this script uses Vite's own programmatic build API to bundle it into a
 * single plain-JS module first (the same transform `vite build` already applies to the app
 * itself), then dynamically imports *that* bundle and runs it (now async — it fetches blog's
 * deployed index.json before generating routes/sitemap). No new runtime dependency (no `tsx`/
 * `vite-node`) is needed — `vite` is already a devDependency.
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "vite";

import { guardArticles } from "./zeroArticleGuard.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const webRoot = join(__dirname, "..");
const distDir = join(webRoot, "dist");

async function bundlePrerenderEntry(outDir: string): Promise<string> {
  await build({
    root: webRoot,
    configFile: false,
    logLevel: "warn",
    define: {
      // Same define as vite.config.ts's own build — sitemap.ts reads this for `lastmod`, and this
      // bundling step is a separate `build()` invocation with its own config, so it needs it too.
      __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10).replace(/-/g, "")),
    },
    build: {
      outDir,
      emptyOutDir: true,
      ssr: join(__dirname, "prerenderEntry.ts"),
      target: "node24",
      rollupOptions: {
        output: { entryFileNames: "prerenderEntry.mjs" },
      },
    },
  });
  return join(outDir, "prerenderEntry.mjs");
}

async function main(): Promise<void> {
  if (!existsSync(distDir)) {
    throw new Error(`prerender: ${distDir} not found — run vite build first`);
  }

  // FR-002 (relaxed to a warning): a site whose published blog has no articles in a language, or
  // whose index is unreachable, is flagged but never blocks the build — the blog publishes on its
  // own schedule, independent of the app's deploy.
  if (process.env.PRERENDER_ALLOW_NO_ARTICLES !== "1") {
    try {
      // CONTENT_ORIGIN: where scripts/assembleSite.mjs serves the freshly built blog/docs/subjects.
      await guardArticles(process.env.CONTENT_ORIGIN ?? "https://learncoreskills.com");
    } catch (error) {
      console.warn(`::warning::${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // The bundle lives inside the web package (not the OS temp dir): Vite's SSR build keeps npm
  // packages external, and the prerender now renders React (legal pages, footer) via
  // react-dom/server, so Node must be able to resolve react & co. by walking up to node_modules.
  const cacheDir = join(webRoot, "node_modules", ".cache");
  mkdirSync(cacheDir, { recursive: true });
  const bundleDir = mkdtempSync(join(cacheDir, "lcs-prerender-"));
  try {
    const bundlePath = await bundlePrerenderEntry(bundleDir);
    const { runPrerender } = (await import(pathToFileURL(bundlePath).href)) as {
      runPrerender: (distDir: string) => Promise<void>;
    };
    await runPrerender(distDir);
  } finally {
    rmSync(bundleDir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
