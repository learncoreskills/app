import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { buildLlmsTxt, legacyOutputPathFor, redirectHtmlFor, withHtmlLang, withRootContent } from "./prerenderEntry.js";

// 041-syllabus-grade-url-structure: a legacy descriptor's `path` ending in `.html` (unlike the
// pre-existing bare-language-redirect case, which never has an extension) requires this to be
// written as a literal file at that exact path, never nested under a further `index.html` (which
// would create an unservable directory literally named `<slug>.html`) — research.md Decision 1 /
// data-model.md's "Derived value" section. `legacyOutputPathFor`/`redirectHtmlFor` remain generic,
// exported utilities exercised here directly; 047-flatten-subject-urls (research.md Decision 4)
// removed the app's own `subjects`-shaped syllabus/activity legacy-redirect descriptors that used
// to be this mechanism's only real caller (routes.ts no longer produces any `.html`-suffixed
// `legacyRedirect` descriptor), so the example paths below use the current flat shape rather than
// a live route.

describe("legacyOutputPathFor", () => {
  it("writes a .html-suffixed legacy path as a literal file, not nested under index.html", () => {
    const path = legacyOutputPathFor(
      "/dist",
      "/mathematics/count-to-20.html",
    );
    expect(path).toBe(join("/dist", "/mathematics/count-to-20.html"));
    expect(path.endsWith("index.html")).toBe(false);
  });

  it("keeps the existing <path>/index.html behavior for an extension-less legacy path", () => {
    const path = legacyOutputPathFor("/dist", "/docs/example");
    expect(path).toBe(join("/dist", "/docs/example", "index.html"));
  });

  it("keeps the existing root-path special case ('/' -> index.html, no double slash)", () => {
    const path = legacyOutputPathFor("/dist", "/");
    expect(path).toBe(join("/dist", "index.html"));
  });
});

describe("legacy .html redirect file on real disk", () => {
  let tmpDir: string | undefined;

  afterEach(() => {
    if (tmpDir !== undefined) rmSync(tmpDir, { recursive: true, force: true });
    tmpDir = undefined;
  });

  it("lands as a real file at the exact old path, containing a redirect to redirectTo — not a directory", () => {
    tmpDir = mkdtempSync(join(tmpdir(), "prerender-test-"));
    const legacyPath = "/mathematics/count-to-20.html";
    const redirectTo = "/en/mathematics/G1/syllabus/count-to-20.html";

    const outputPath = legacyOutputPathFor(tmpDir, legacyPath);
    mkdirSync(join(tmpDir, "mathematics"), { recursive: true });
    writeFileSync(outputPath, redirectHtmlFor(redirectTo), "utf-8");

    const stat = statSync(outputPath);
    expect(stat.isFile()).toBe(true);
    expect(stat.isDirectory()).toBe(false);

    const contents = readFileSync(outputPath, "utf-8");
    expect(contents).toContain(`url=${redirectTo}`);
    expect(contents).toContain(`href="${redirectTo}"`);
  });
});

describe("redirectHtmlFor", () => {
  it("uses the caller-supplied target verbatim (no hardcoded /en prefix assumption)", () => {
    const html = redirectHtmlFor("/en/mathematics/G1/syllabus/count-to-20.html");
    expect(html).toContain(
      'content="0;url=/en/mathematics/G1/syllabus/count-to-20.html"',
    );
    expect(html).toContain(
      'href="/en/mathematics/G1/syllabus/count-to-20.html"',
    );
  });
});

describe("withHtmlLang", () => {
  it("declares the page's own language on the English shell", () => {
    expect(withHtmlLang('<html lang="en"><head>', "fr")).toBe('<html lang="fr"><head>');
  });
});

describe("withRootContent", () => {
  it("puts crawler-readable content inside the empty root div, leaving the rest untouched", () => {
    const html = withRootContent('<body><div id="root"></div><script></script></body>', "<noscript>hi</noscript>");
    expect(html).toBe('<body><div id="root"><noscript>hi</noscript></div><script></script></body>');
  });
});

describe("buildLlmsTxt", () => {
  it("follows the llms.txt shape: H1, blockquote summary, and absolute links incl. the sitemap", () => {
    const txt = buildLlmsTxt();
    expect(txt.startsWith("# Learn Core Skills\n")).toBe(true);
    expect(txt).toContain("\n> ");
    expect(txt).toContain("(https://learncoreskills.com/en)");
    expect(txt).toContain("(https://learncoreskills.com/sitemap.xml)");
  });
});
