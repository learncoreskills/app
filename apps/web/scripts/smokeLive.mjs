/* global fetch, URL, process, console, setTimeout */
/**
 * Live-site smoke checks C1-C7 (058-adsense-compliance, contracts/live-site-checks.md).
 * Run as `node scripts/smokeLive.mjs [baseUrl]` (default https://learncoreskills.com). Prints one
 * `PASS|FAIL <id> <detail>` line per check and a final `ALL PASS` or `FAIL: <id>[,<id>]`; exits
 * non-zero on any failure. Retries the whole run for up to ~5 min while Pages propagates.
 * The pure helpers are exported for smokeLive.test.ts.
 */
import { pathToFileURL } from "node:url";

export const DEFAULT_BASE_URL = "https://learncoreskills.com";
export const EXPECTED_ADS_TXT = "google.com, pub-2503112416832365, DIRECT, f08c47fec0942fa0";
export const MIN_ARTICLES_PER_LANGUAGE = 12;
export const MIN_RAW_WORDS = 300;
const LANGS = ["en", "fr"];
const LEGAL = ["privacy", "about", "contact"];
const RETRY_MS = 15_000;
const MAX_WAIT_MS = 5 * 60_000;

/** Visible words in raw HTML, without executing scripts: drops script/style blocks, comments and
 *  tags, then counts whitespace-separated tokens containing a letter or digit. */
export function rawHtmlWordCount(html) {
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;|&#\d+;/gi, " ");
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** `<loc>` URLs of a sitemap.xml. */
export function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

/** True when ads.txt holds exactly the expected line (ignoring blank lines and comments). */
export function adsTxtMatches(text, expected = EXPECTED_ADS_TXT) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));
  return lines.length === 1 && lines[0].replace(/\s+/g, " ") === expected;
}

/** robots.txt problems: a Disallow that blocks all content, or anything for Mediapartners-Google. */
export function robotsProblems(text) {
  const problems = [];
  let agents = [];
  let inGroupHeader = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === "user-agent") {
      if (!inGroupHeader) agents = [];
      agents.push(value.toLowerCase());
      inGroupHeader = true;
      continue;
    }
    inGroupHeader = false;
    if (field === "disallow" && value !== "") {
      if (agents.includes("mediapartners-google")) problems.push(`Mediapartners-Google disallowed: ${value}`);
      else if (agents.includes("*") && (value === "/" || value.startsWith("/en") || value.startsWith("/fr"))) {
        problems.push(`content disallowed: ${value}`);
      }
    }
  }
  return problems;
}

const ENGLISH_STOPWORDS = new Set(["the", "and", "of", "is", "to", "with", "that", "for", "are", "you"]);

/** Share of tokens that are common English function words (a cheap "is this English?" signal). */
export function englishStopwordShare(html) {
  const words = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
  if (words.length === 0) return 0;
  return words.filter((w) => ENGLISH_STOPWORDS.has(w)).length / words.length;
}

/** Other-language alternate URL from the page's hreflang links, if any. */
export function counterpartHref(html, lang) {
  const other = lang === "en" ? "fr" : "en";
  const tag = new RegExp(`<link[^>]*hreflang="${other}"[^>]*>`, "i").exec(html)?.[0];
  return tag ? /href="([^"]+)"/i.exec(tag)?.[1] : undefined;
}

async function get(base, path) {
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const res = await fetch(url, { redirect: "follow" });
  return { status: res.status, text: await res.text(), url };
}

const pathOf = (url) => new URL(url).pathname;

/** Runs every check once; returns [{ id, ok, detail }]. */
export async function runChecks(base) {
  const results = [];
  const record = (id, ok, detail) => results.push({ id, ok, detail });
  const guard = async (id, fn) => {
    try {
      await fn();
    } catch (error) {
      record(id, false, `error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  await guard("C1", async () => {
    const bad = [];
    for (const p of ["/blog/index.json", "/docs/index.json", "/subjects/index.json"]) {
      const r = await get(base, p);
      try {
        if (r.status !== 200) throw new Error(String(r.status));
        JSON.parse(r.text);
      } catch (e) {
        bad.push(`${p} (${e instanceof Error ? e.message : e})`);
      }
    }
    record("C1", bad.length === 0, bad.length === 0 ? "3 indexes ok" : bad.join(", "));
  });

  let urls = [];
  await guard("C2", async () => {
    urls = sitemapUrls((await get(base, "/sitemap.xml")).text);
    const paths = urls.map(pathOf);
    const problems = [];
    for (const lang of LANGS) {
      const n = paths.filter((p) => p.startsWith(`/${lang}/blog/`) && p !== `/${lang}/blog/`).length;
      if (n < MIN_ARTICLES_PER_LANGUAGE) problems.push(`${lang} articles ${n}<${MIN_ARTICLES_PER_LANGUAGE}`);
      for (const page of LEGAL) if (!paths.includes(`/${lang}/${page}`)) problems.push(`missing /${lang}/${page}`);
    }
    const thin = await get(base, "/thin-pages.json");
    if (thin.status === 200) {
      const listed = new Set(JSON.parse(thin.text).map((u) => pathOf(new URL(u, base).href)));
      const hit = paths.filter((p) => listed.has(p));
      if (hit.length > 0) problems.push(`${hit.length} thin pages in sitemap`);
    }
    record("C2", problems.length === 0, problems.length === 0 ? `${urls.length} urls` : problems.join("; "));
  });

  const paths = urls.map(pathOf);
  const articles = Object.fromEntries(
    LANGS.map((l) => [l, paths.filter((p) => p.startsWith(`/${l}/blog/`) && p !== `/${l}/blog/`).slice(0, 3)]),
  );
  const activity = paths.find((p) => /\.html$/.test(p) && p.startsWith("/en/")) ?? "/en/mathematics";

  await guard("C3", async () => {
    const sample = [...articles.en, ...articles.fr, ...LANGS.flatMap((l) => LEGAL.map((p) => `/${l}/${p}`))];
    const short = [];
    for (const p of sample) {
      const words = rawHtmlWordCount((await get(base, p)).text);
      if (words < MIN_RAW_WORDS) short.push(`${p}=${words}`);
    }
    const ok = articles.en.length > 0 && short.length === 0;
    record("C3", ok, short.length ? `under ${MIN_RAW_WORDS} words: ${short.join(", ")}` : `${sample.length} pages checked`);
  });

  await guard("C4", async () => {
    const pages = ["/", "/en", activity, "/en/parent", "/en/docs", "/404.html", ...LEGAL.map((p) => `/en/${p}`)];
    const bad = [];
    for (const p of pages) {
      if (/adsbygoogle|googlesyndication/i.test((await get(base, p)).text)) bad.push(p);
    }
    record("C4", bad.length === 0, bad.length ? `ad code on ${bad.join(", ")}` : `${pages.length} pages clean`);
  });

  await guard("C5", async () => {
    const ads = await get(base, "/ads.txt");
    const robots = await get(base, "/robots.txt");
    const problems = [];
    if (ads.status !== 200 || !adsTxtMatches(ads.text)) problems.push("ads.txt mismatch");
    problems.push(...robotsProblems(robots.text));
    record("C5", problems.length === 0, problems.length ? problems.join("; ") : "ads.txt and robots.txt ok");
  });

  await guard("C6", async () => {
    const problems = [];
    for (const lang of LANGS) {
      for (const p of articles[lang]) {
        const { text } = await get(base, p);
        const href = counterpartHref(text, lang);
        if (!href) problems.push(`${p} has no counterpart link`);
        else if ((await get(base, href)).status !== 200) problems.push(`${p} counterpart ${href} not 200`);
        if (lang === "fr" && englishStopwordShare(text) > 0.08) problems.push(`${p} looks English`);
      }
    }
    const ok = articles.en.length + articles.fr.length > 0 && problems.length === 0;
    record("C6", ok, problems.length ? problems.join("; ") : "counterparts ok");
  });

  await guard("C7", async () => {
    const problems = [];
    for (const lang of LANGS) {
      const pages = [`/${lang}`, articles[lang][0], activity.replace(/^\/en\//, `/${lang}/`), `/${lang}/parent`].filter(Boolean);
      for (const p of pages) {
        const { text } = await get(base, p);
        for (const page of LEGAL) if (!text.includes(`/${lang}/${page}`)) problems.push(`${p} lacks /${lang}/${page}`);
      }
    }
    const notFound = (await get(base, "/404.html")).text;
    if (!LEGAL.every((page) => LANGS.some((l) => notFound.includes(`/${l}/${page}`)))) problems.push("404 lacks footer links");
    record("C7", problems.length === 0, problems.length ? problems.join("; ") : "footer links ok");
  });

  return results;
}

async function main() {
  const base = (process.argv[2] ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const deadline = Date.now() + MAX_WAIT_MS;
  let results;
  for (;;) {
    results = await runChecks(base);
    if (results.every((r) => r.ok) || Date.now() + RETRY_MS > deadline) break;
    console.error(`smokeLive: ${results.filter((r) => !r.ok).map((r) => r.id).join(",")} failing, retrying in ${RETRY_MS / 1000}s`);
    await new Promise((r) => setTimeout(r, RETRY_MS));
  }
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} ${r.id} ${r.detail}`);
  const failed = results.filter((r) => !r.ok).map((r) => r.id);
  console.log(failed.length === 0 ? "ALL PASS" : `FAIL: ${failed.join(",")}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await main();
}
