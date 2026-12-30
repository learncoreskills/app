/* global process, console, URL */
// Builds the whole site from the four source repos into one folder, ready to deploy.
// Layout expected (same locally and in CI): <root>/app, <root>/specs, <root>/blog, <root>/subjects/<subject>.
// Every folder of <root>/subjects with a package.json and a sea.json is a subject (not those starting with _ or .).
//   node scripts/assembleSite.mjs [--out <folder>]     default: <root>/app/site
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cardList } from "./cardList.mjs";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(app, "..");
const subjectsRoot = join(root, "subjects");
const math = join(subjectsRoot, "mathematics");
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

/** 099 US2: each subject lists its files, with a version that changes with their content, for offline use. */
function writeSeaFiles(subjects) {
  for (const entry of readdirSync(subjects, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folder = join(subjects, entry.name);
    const files = readdirSync(folder, { recursive: true })
      .map((name) => name.replaceAll("\\", "/"))
      .filter((name) => name !== "sea-files.json" && statSync(join(folder, name)).isFile())
      .sort();
    const hash = createHash("sha256");
    for (const name of files) hash.update(name).update(readFileSync(join(folder, name)));
    const urls = files.map((name) => `/subjects/${entry.name}/${name.split("/").map(encodeURIComponent).join("/")}`);
    writeFileSync(join(folder, "sea-files.json"), JSON.stringify({ version: hash.digest("hex").slice(0, 12), files: urls }));
  }
}

for (const repo of [math, blog, specs]) if (!existsSync(join(repo, "package.json"))) throw new Error(`missing repo: ${repo}`);
// mathematics first: the app build reads its sea.json
const others = readdirSync(subjectsRoot)
  .filter((name) => !/^[_.]/.test(name) && name !== "mathematics")
  .map((name) => join(subjectsRoot, name))
  .filter((repo) => existsSync(join(repo, "package.json")) && existsSync(join(repo, "sea.json")));

const work = mkdtempSync(join(tmpdir(), "lcs-site-"));
const content = join(work, "content");
try {
  // subjects depend on the app's shared packages, so those are installed first
  await run(app, "npm install --no-audit --no-fund --prefer-offline");
  const index = join(content, "subjects/index.json");
  for (const repo of [math, ...others]) {
    // in CI the vendored copies are rebuilt so they cannot be stale; locally they are tracked files, left alone
    if (process.env.CI) await run(repo, "node scripts/refresh-vendor.mjs ../../app");
    await run(repo, "npm install --no-audit --no-fund --prefer-offline");
    await run(repo, "npm run build");
    // each subject adds its own entry to the list built so far
    await run(repo, "node --experimental-strip-types scripts/build-subjects-index.ts", { EXISTING_INDEX_PATH: index });
    cpSync(join(repo, "dist"), join(content, "subjects", JSON.parse(readFileSync(join(repo, "sea.json"), "utf8")).id), { recursive: true });
    cpSync(join(repo, "dist-subjects-index/index.json"), index);
  }
  // the only thing the app build reads from the vendored subject package is the list of islands
  cpSync(join(math, "sea.json"), join(app, "node_modules/@learncoreskills/subject-math/sea.json"));

  await run(blog, "node --experimental-strip-types scripts/buildIndex.ts");
  await run(specs, "node --experimental-strip-types scripts/buildDocsIndex.ts");

  cpSync(join(blog, "dist"), join(content, "blog"), { recursive: true });
  cpSync(join(specs, "dist"), join(content, "docs"), { recursive: true });
  writeSeaFiles(join(content, "subjects"));
  // 099 US6: the only card ids the community service accepts
  const seas = [math, ...others].map((repo) => {
    const sea = JSON.parse(readFileSync(join(repo, "sea.json"), "utf8"));
    return { folder: sea.id, sea };
  });
  const mathsFriends = JSON.parse(readFileSync(join(app, "apps/web/src/domain/sea/mathsFriends.json"), "utf8"));
  writeFileSync(join(content, "subjects/cards.json"), JSON.stringify(cardList(seas, { mathematics: mathsFriends })));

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
