/* global process, console, URL */
// Builds the whole site from the four source repos into one folder, ready to deploy.
// Layout expected (same locally and in CI): <root>/app, <root>/specs, <root>/blog, <root>/subjects/mathematics.
//   node scripts/assembleSite.mjs [--out <folder>]     default: <root>/app/site
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(app, "..");
const math = join(root, "subjects/mathematics");
const blog = join(root, "blog");
const specs = join(root, "specs");
const outFlag = process.argv.indexOf("--out");
const out = resolve(outFlag > -1 ? process.argv[outFlag + 1] : join(app, "site"));

/** Runs a command and rejects on failure. Async, so the content server below keeps answering meanwhile. */
function run(cwd, command, env) {
  console.log(`\n> ${command}  (${cwd})`);
  return new Promise((done, fail) => {
    const child = spawn(command, { cwd, shell: true, stdio: "inherit", env: { ...process.env, ...env } });
    child.on("error", fail);
    child.on("exit", (code) => (code === 0 ? done() : fail(new Error(`"${command}" failed in ${cwd} (exit ${code})`))));
  });
}

function serve(folder) {
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)).replace(/^([/\\]|\.\.)+/, "");
    const file = join(folder, path);
    if (!existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
    if (file.endsWith(".json")) response.setHeader("content-type", "application/json; charset=utf-8");
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

for (const repo of [math, blog, specs]) if (!existsSync(join(repo, "package.json"))) throw new Error(`missing repo: ${repo}`);

const work = mkdtempSync(join(tmpdir(), "lcs-site-"));
const content = join(work, "content");
try {
  // mathematics depends on the app's shared packages, so those are installed first
  await run(app, "npm install --no-audit --no-fund");
  // in CI the vendored copies are rebuilt so they cannot be stale; locally they are tracked files, left alone
  if (process.env.CI) await run(math, "node scripts/refresh-vendor.mjs ../../app");
  await run(math, "npm install --no-audit --no-fund");
  await run(math, "npm run build");
  await run(math, "node --experimental-strip-types scripts/build-subjects-index.ts");
  await run(math, `npm pack --pack-destination "${work}"`);
  const tarball = readdirSync(work).find((name) => name.endsWith(".tgz"));
  cpSync(join(work, tarball), join(app, "apps/web/vendor/learncoreskills-subject-math-0.1.0.tgz"));
  await run(app, "npm install --no-audit --no-fund");

  await run(blog, "node --experimental-strip-types scripts/buildIndex.ts");
  await run(specs, "node --experimental-strip-types scripts/buildDocsIndex.ts");

  cpSync(join(math, "dist"), join(content, "subjects/mathematics"), { recursive: true });
  cpSync(join(math, "dist-subjects-index/index.json"), join(content, "subjects/index.json"));
  cpSync(join(blog, "dist"), join(content, "blog"), { recursive: true });
  cpSync(join(specs, "dist"), join(content, "docs"), { recursive: true });

  const server = await serve(content);
  try {
    await run(app, "npm run build --workspace apps/web", { CONTENT_ORIGIN: `http://127.0.0.1:${server.address().port}` });
  } finally {
    server.close();
  }

  // keep .git and CNAME in case the target is a site repository
  if (existsSync(out)) for (const name of readdirSync(out)) if (name !== ".git" && name !== "CNAME") rmSync(join(out, name), { recursive: true, force: true });
  const dist = join(app, "apps/web/dist");
  cpSync(dist, out, { recursive: true });
  cpSync(content, out, { recursive: true });
  // unknown paths get the app shell, which routes them in the browser
  if (!existsSync(join(out, "404.html"))) cpSync(join(out, "index.html"), join(out, "404.html"));
  console.log(`\nSite assembled in ${out}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
