/* global document, getComputedStyle, innerWidth, NodeFilter, WebSocket, URL, Buffer, process, console, setTimeout */
/**
 * Spec 095: looks at the real screens in a real browser. Serves a built site, opens every kind of screen in English
 * and French at several window sizes, and checks what a unit test cannot see: text contrast, nothing wider than the
 * window, the question and its answers on screen, and no footer, build number or ad on a child's screen.
 *
 *   node scripts/checkScreens.mjs <site folder> [--shots <folder>] [--chrome <path>]
 *
 * The folder is a finished build with `subjects/` in it (e.g. distrib-local). No dependencies: it drives the installed
 * Chrome over its debugging protocol, in a throw-away profile.
 */
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const site = resolve(args[0] ?? "");
const shots = option("--shots");
const only = option("--only");
const CHROMES = [option("--chrome"), process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
const chromePath = CHROMES.find((p) => p !== undefined && existsSync(p));
if (args[0] === undefined || !existsSync(join(site, "index.html"))) throw new Error("usage: checkScreens.mjs <folder with a built site>");
if (chromePath === undefined) throw new Error("Chrome not found: pass --chrome <path>");
if (shots !== undefined) mkdirSync(shots, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/json" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\]|\.\.)+/, "");
  let file = join(site, path);
  if (!file.startsWith(site)) file = site;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) {
    if (extname(path) !== "") return void res.writeHead(404).end();
    file = join(site, "index.html");
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

const profile = mkdtempSync(join(tmpdir(), "lcs-screens-"));
const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise((done, fail) => {
  let text = "";
  chrome.stderr.on("data", (d) => {
    text += d;
    const m = /ws:\/\/\S+/.exec(text);
    if (m) done(m[0]);
  });
  setTimeout(() => fail(new Error("Chrome did not start")), 20000).unref();
});
const socket = new WebSocket(wsUrl);
await new Promise((done) => (socket.onopen = done));
let nextId = 0;
const waiting = new Map();
const errors = new Map();
socket.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.method === "Runtime.exceptionThrown") errors.get(m.sessionId)?.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  const w = waiting.get(m.id);
  if (w === undefined) return;
  waiting.delete(m.id);
  if (m.error) w.fail(new Error(m.error.message));
  else w.done(m.result);
};
const send = (method, params = {}, sessionId) =>
  new Promise((done, fail) => {
    const id = ++nextId;
    waiting.set(id, { done, fail });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** One throw-away window: its own storage, one size. */
async function openWindow(width, height, storage = {}) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  errors.set(sessionId, []);
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  await call("Emulation.setFocusEmulationEnabled", { enabled: true });
  await call("Page.addScriptToEvaluateOnNewDocument", { source: `if (localStorage.length === 0) { const s = ${JSON.stringify(storage)}; for (const k in s) localStorage.setItem(k, s[k]); }` });
  const run = async (expression) => {
    const r = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const window_ = {
    width,
    height,
    run,
    errors: errors.get(sessionId),
    go: async (path) => void (await call("Page.navigate", { url: origin + path })),
    until: async (condition, what = condition, ms = 20000) => {
      const end = Date.now() + ms;
      for (;;) {
        if (await run(`(() => { try { return Boolean(${condition}); } catch { return false; } })()`).catch(() => false)) return;
        if (Date.now() > end) {
          await window_.shot(`timeout-${width}-${what.replace(/\W+/g, "-").slice(0, 30)}`);
          throw new Error(`timed out: ${what}`);
        }
        await sleep(80);
      }
    },
    reducedMotion: (on) => call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: on ? "reduce" : "" }] }),
    shot: async (name) => {
      if (shots === undefined) return;
      const { data } = await call("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(shots, `${name}.png`), Buffer.from(data, "base64"));
    },
    key: async (key, code, keyCode) => {
      await call("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: keyCode, ...(key === "Enter" && { text: "\r" }) });
      await call("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode });
    },
    close: () => send("Target.disposeBrowserContext", { browserContextId }),
  };
  return window_;
}

/** Runs in the page: every visible piece of text against what is painted behind it. */
function lookAtPage(childScreen) {
  const problems = [];
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (css) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = "#000";
    canvas.fillStyle = css;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  };
  const light = ([r, g, b]) => [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  const over = (top, under) => under.map((v, i) => (i === 3 ? 255 : (top[i] * top[3] + v * (255 - top[3])) / 255));
  const behind = (el) => {
    const layers = [];
    for (let e = el; e !== null; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.backgroundImage.includes("gradient") || style.backgroundImage.includes("url")) return null;
      const c = rgba(style.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 255) break;
    }
    return layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255, 255]);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent.trim();
    if (text === "" || seen.has(el) || !/[\p{L}\p{N}]/u.test(text) || el.closest("svg, script, style, noscript, option, [inert], :disabled")) continue;
    seen.add(el);
    const box = el.getBoundingClientRect();
    if (box.width < 2 || box.height < 2 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(el);
    const back = behind(el);
    if (back === null) continue;
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const r = ratio(over(rgba(style.color), back), back);
    if (r < (large ? 3 : 4.5) - 0.01) problems.push(`contrast ${r.toFixed(2)} on "${text.slice(0, 40)}" (${el.className || el.tagName})`);
    if (childScreen && size < 16 && el.closest(".sea") !== null) problems.push(`text of ${size}px: "${text.slice(0, 40)}" (${el.className || el.tagName})`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) problems.push(`page is ${document.documentElement.scrollWidth}px wide in a ${innerWidth}px window`);
  if (childScreen) {
    for (const el of document.querySelectorAll(".site-footer, .app-nav, .build-info, .ad-card, .house-banner, .adsbygoogle")) if (el.checkVisibility()) problems.push(`${el.className} is visible on a child's screen`);
    for (const el of document.querySelectorAll(".sea :is(button, a, select), .sea-owl :is(button, a)")) {
      const b = el.getBoundingClientRect();
      if (el.closest("svg") === null && b.width > 0 && (b.width < 43.5 || b.height < 43.5)) problems.push(`target ${Math.round(b.width)}x${Math.round(b.height)}: ${el.getAttribute("aria-label") ?? el.textContent.slice(0, 30)}`);
      if (b.width > 0 && (b.left < -1 || b.right > innerWidth + 1) && el.closest(".sea-isle") === null) problems.push(`outside the window: ${el.getAttribute("aria-label") ?? el.textContent.slice(0, 30)}`);
    }
    if (document.querySelector(".sea-owl-says") === null) problems.push("the owl says nothing");
    const owl = document.querySelector(".sea-owl")?.getBoundingClientRect();
    if (owl !== undefined && innerWidth >= 390 && owl.height > 98) problems.push(`the owl's bar grew to ${Math.round(owl.height)}px`);
    if (document.querySelectorAll(".sea-go").length > 1) problems.push("more than one yellow button");
  }
  return problems;
}

/** Runs in the page: the question is not covered by the sound buttons, and it and the answers are on screen. */
function lookAtQuestion(mustFit) {
  const problems = [];
  const question = document.querySelector(".scene-caption, .choice-card > p, .equation-card > p");
  const tools = document.querySelector(".stage-tools").getBoundingClientRect();
  if (question !== null) {
    const q = question.getBoundingClientRect();
    if (q.left < tools.right && q.right > tools.left && q.top < tools.bottom && q.bottom > tools.top) problems.push("sound buttons cover the question");
    if (question.scrollWidth > question.clientWidth + 1) problems.push("the question is cut off");
  }
  const body = document.querySelector(".sea-game-body");
  if (mustFit && body.scrollHeight > body.clientHeight + 1) problems.push(`game is ${body.scrollHeight}px high in ${body.clientHeight}px`);
  return problems;
}

const CHILD = "child-1";
const CAPTAIN = { size: 1, skin: 2, hair: 1, hairColour: 1, clothes: 0, glasses: 0 };
const child = (quest) => ({
  "learncoreskills.profiles": JSON.stringify({ children: [{ id: CHILD, alias: "Lea", birthYear: new Date().getFullYear() - 7, createdAt: Date.now() }], activeChildId: CHILD }),
  ...(quest !== undefined && { [`lcs.quest.${CHILD}`]: JSON.stringify({ version: 1, captain: CAPTAIN, stars: {}, backfilled: true, friends: ["tizon"], crew: ["tizon"], reviews: [], boat: null, timer: false, look: 3, ...quest }) }),
});

const found = [];
const report = (name, problems) => {
  for (const p of new Set(problems)) found.push(`${name}: ${p}`);
};
async function check(w, name, { childScreen = true } = {}) {
  await sleep(350);
  report(name, await w.run(`(${lookAtPage})(${childScreen})`));
  await w.shot(name);
}

const MAP_READY = 'document.querySelectorAll(".sea-isle").length === 16';
const STILL = 'document.querySelectorAll(".sea-layer").length === 1 && document.getAnimations().every((a) => a.effect.getTiming().iterations === Infinity || a.playState !== "running")';
const click = (selector) => `document.querySelector(${JSON.stringify(selector)}).click()`;

/** From the home page of a new visitor to the map, then an island, a game and the crew, in one window. */
async function tour(lang, width, height) {
  const at = (screen) => `${lang}-${width}-${screen}`;
  const visitor = await openWindow(width, height);
  await visitor.go(`/${lang}/`);
  await visitor.until('document.querySelector(".home-intro-step")', "home");
  await check(visitor, at("home"), { childScreen: false });
  await visitor.close();

  const newChild = await openWindow(width, height, child());
  await newChild.go(`/${lang}/`);
  await newChild.until('document.querySelector(".sea-big-captain")', "captain maker from home");
  await check(newChild, at("captain"));
  await newChild.run(click(".sea-go"));
  await newChild.until('document.querySelectorAll(".sea-pick").length === 3', "starters");
  await check(newChild, at("starter"));
  await newChild.run(click(".sea-go"));
  await newChild.until('document.querySelector(".sea-door")', "main page after the captain");
  await check(newChild, at("seas"));
  await newChild.run('document.querySelector(".sea-mists").scrollIntoView({ block: "center" })');
  await newChild.run(click(".sea-mist"));
  await check(newChild, at("seas-mist"));
  await newChild.run(click(".sea-door[data-sea=mathematics]"));
  await newChild.until(MAP_READY, "map from the main page");
  report(at("captain"), newChild.errors);
  await newChild.close();

  const w = await openWindow(width, height, child({}));
  await w.go(`/${lang}/mathematics`);
  await w.until(MAP_READY, "map");
  await check(w, at("map"));
  await w.run('document.querySelector(\'.sea-isle[data-isle="fr"]\').dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))');
  await w.until(`location.pathname.endsWith("/mathematics/fractions") && document.querySelector(".sea-stop") && ${STILL}`, "island");
  await check(w, at("island"));
  await w.go(`/${lang}/mathematics/number-sense`);
  await w.until('document.querySelector(".sea-stop")', "first island");
  await check(w, at("numeria"));
  await w.run(click(".sea-go"));
  await w.until(`document.querySelector(".sea-session") && ${STILL}`, "game");
  await check(w, at("game"));
  report(at("game"), await w.run(`(${lookAtQuestion})(${width >= 390})`));
  // The longest questions: about 170 letters.
  await w.run('for (const q of document.querySelectorAll(".scene-caption, .choice-card > p")) q.textContent = "Combien de coquillages y a-t-il en tout sur la plage quand les trois amis ont chacun ramassé quatre-vingt-dix-neuf coquillages et en ont perdu quatre en route vers le bateau ?"');
  report(at("long question"), await w.run(`(${lookAtQuestion})(false)`));
  await w.run("history.back()");
  await w.until(`document.querySelector(".sea-stop") && ${STILL}`, "back on the island");
  await w.run("history.back()");
  await w.go(`/${lang}/mathematics/mental-fluency`);
  await w.until('document.querySelector(".sea-creature-stop")', "key island");
  await check(w, at("zoomia"));
  await w.go(`/${lang}/mathematics/crew`);
  await w.until('location.pathname.endsWith("/collection") && document.querySelector(".sea-crew-boat")', "collection from the old crew address");
  await check(w, at("collection"));
  await w.run(click("[data-creature=tizon]"));
  await w.until(`document.querySelector(".sea-facts") && ${STILL}`, "a friend's page");
  await check(w, at("friend"));
  await w.go(`/${lang}/collection/zwip`);
  await w.until('document.querySelector(".sea-portrait")', "a creature still to meet");
  await check(w, at("unknown"));
  await w.go(`/${lang}/parent`);
  await w.until('document.querySelector("#sea-settings-heading")', "parent area");
  await check(w, at("parent"), { childScreen: false });
  report(at("tour"), w.errors);
  await w.close();
}

/** One whole round with every answer wrong, by keyboard and mouse together, then the shell horn and its review. */
async function quest(lang) {
  const at = (screen) => `${lang}-quest-${screen}`;
  const w = await openWindow(390, 780, child({}));
  const answerWrong = async (expectOwl = true) => {
    await w.until('document.querySelector(".sea-session .activity-stage")?.dataset.outcome === "pending"', "a question");
    await w.run(`(() => {
      const right = (b) => b.disabled;
      const key = document.querySelector(".kp-keys button:not(:disabled), .nt-keys button:not(:disabled)");
      if (key !== null) { key.focus(); key.click(); return; }
      const options = [...document.querySelectorAll(".choice-option, .scene-card button:not(.fg-go)")].filter((b) => !right(b));
      options[0]?.click();
    })()`);
    await sleep(60);
    if (await w.run('document.querySelector(".kp-keys, .nt-keys") !== null')) await w.key("Enter", "Enter", 13);
    else await w.run('document.querySelector(".scene-card .fg-go:not(:disabled)")?.click()');
    await w.until('document.querySelector(".sea-session .activity-stage").dataset.outcome !== "pending"', "feedback");
    if (!expectOwl) return;
    const wrong = await w.run('document.querySelector(".sea-session .activity-stage").dataset.outcome === "wrong"');
    if (wrong) await w.until('(() => { const b = document.querySelector(".sea-go")?.getBoundingClientRect(); return b && b.bottom <= innerHeight; })()', "the correction with its Next button");
  };
  const playAll = async (count, name) => {
    for (let i = 0; i < count; i++) {
      await answerWrong();
      if (i === 0) await check(w, at(name));
      const before = await w.run('document.querySelector(".sea-track-count").textContent');
      await w.run('document.querySelector(".sea-go")?.click()');
      await w.until(`document.querySelector(".sea-track-count")?.textContent !== ${JSON.stringify(before)}`, "the next question");
    }
  };
  await w.go(`/${lang}/mathematics/number-sense/g2`);
  await w.until('document.querySelector(".sea-stop[data-state=current]")', "island");
  await w.run(click(".sea-go"));
  await playAll(10, "wrong");
  await w.until('document.querySelector(".sea-end")', "end of the round");
  await sleep(1700);
  await check(w, at("end"));
  if ((await w.run('document.querySelector(".sea-stars span").textContent')) === "0") found.push(`${at("end")}: a finished round gave no star`);
  const stars = await w.run('document.querySelector(".sea-stars span").textContent');
  await w.go(`/${lang}/mathematics`);
  await w.until(MAP_READY, "map after a round");
  if ((await w.run('document.querySelector(".sea-stars span").textContent')) !== stars) found.push(`${at("end")}: the map forgot the stars after a reload`);
  await w.go(`/${lang}/parent`);
  await w.until('document.querySelector(".sea-report tbody")', "parent table");
  if (!(await w.run('document.querySelector(".sea-report tbody td:last-child").textContent')).endsWith(` ${stars}`)) found.push(`${at("end")}: the Parent Area shows other stars than the map`);

  // Three islanders helped: the horn is ready.
  for (const island of ["number-sense", "place-value", "operations"]) {
    await w.go(`/${lang}/mathematics/${island}/g2`);
    await w.until('document.querySelector(".sea-stop")', island);
    await w.run(`(() => { const k = "lcs.quest.${CHILD}"; const q = JSON.parse(localStorage.getItem(k)); for (const s of [...document.querySelectorAll(".sea-stop")].slice(0, 3)) q.stars["G2/" + s.dataset.stop] = 3; localStorage.setItem(k, JSON.stringify(q)); })()`);
  }
  await w.go(`/${lang}/mathematics`);
  await w.until(MAP_READY, "map with the horn");
  await check(w, at("horn"));
  await w.run(click(".sea-go"));
  await w.until('document.querySelector(".sea-session .activity-stage")', "review");
  await check(w, at("review"));
  if (await w.run('document.querySelector(".sea-power") !== null')) found.push(`${at("review")}: powers in a review`);
  report(at("quest"), w.errors);
  await w.close();
}

const SIZES = [[360, 640], [390, 780], [600, 900], [768, 1024], [1024, 768], [1280, 800]];
const jobs = ["en", "fr"].flatMap((lang) => SIZES.map(([width, height]) => [`${lang}-${width}`, () => tour(lang, width, height)]));
for (const lang of ["en", "fr"]) jobs.unshift([`${lang}-quest`, () => quest(lang)]);
const queue = jobs.filter(([name]) => only === undefined || name.includes(only));
const started = Date.now();
const total = queue.length;
try {
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
        await job[1]().catch((e) => found.push(`${job[0]}: ${e.message}`));
      }
    }),
  );
} finally {
  socket.close();
  const gone = new Promise((done) => chrome.once("exit", done));
  chrome.kill();
  await Promise.race([gone, sleep(3000)]);
  server.close();
  server.closeAllConnections();
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    // The throw-away profile stays in the temp folder when Chrome still holds a file.
  }
}
for (const line of found) console.log(line);
console.log(found.length === 0 ? `ALL PASS (${total} tours, ${Math.round((Date.now() - started) / 1000)} s)` : `FAIL: ${found.length} problems (${Math.round((Date.now() - started) / 1000)} s)`);
process.exitCode = found.length === 0 ? 0 : 1;
