import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { legacyOutputPathFor, redirectHtmlFor } from "./prerenderEntry.js";

// 041-syllabus-grade-url-structure (T016): a legacy descriptor's `path` for the old flat
// syllabus/activity URLs ends in `.html` (unlike the pre-existing bare-language-redirect case,
// which never has an extension) — research.md Decision 1 / data-model.md's "Derived value"
// section requires this to be written as a literal file at that exact path, never nested under a
// further `index.html` (which would create an unservable directory literally named
// `<slug>.html`).

describe("legacyOutputPathFor", () => {
  it("writes a .html-suffixed legacy path as a literal file, not nested under index.html", () => {
    const path = legacyOutputPathFor(
      "/dist",
      "/subjects/mathematics/count-to-20.html",
    );
    expect(path).toBe(join("/dist", "/subjects/mathematics/count-to-20.html"));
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
    const legacyPath = "/subjects/mathematics/count-to-20.html";
    const redirectTo = "/en/subjects/mathematics/G1/syllabus/count-to-20.html";

    const outputPath = legacyOutputPathFor(tmpDir, legacyPath);
    mkdirSync(join(tmpDir, "subjects", "mathematics"), { recursive: true });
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
    const html = redirectHtmlFor("/en/subjects/mathematics/G1/syllabus/count-to-20.html");
    expect(html).toContain(
      'content="0;url=/en/subjects/mathematics/G1/syllabus/count-to-20.html"',
    );
    expect(html).toContain(
      'href="/en/subjects/mathematics/G1/syllabus/count-to-20.html"',
    );
  });
});
