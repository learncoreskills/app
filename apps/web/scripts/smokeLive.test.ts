import { describe, expect, it } from "vitest";

import {
  counterpartHref,
  englishStopwordShare,
  rawHtmlWordCount,
  robotsProblems,
  sitemapUrls,
} from "./smokeLive.mjs";

describe("rawHtmlWordCount", () => {
  it("counts visible words and ignores scripts, styles, comments and tags", () => {
    const html =
      "<html><head><style>p{color:red}</style><script>var a = 'x y z';</script></head><body><!-- c d --><p>one <b>two</b> three</p></body></html>";
    expect(rawHtmlWordCount(html)).toBe(3);
  });

  it("returns 0 for an empty shell", () => {
    expect(rawHtmlWordCount('<div id="root"></div>')).toBe(0);
  });

  it("counts accented words", () => {
    expect(rawHtmlWordCount("<p>Les élèves comptent jusqu'à dix</p>")).toBe(5);
  });
});

describe("sitemapUrls", () => {
  it("extracts every loc", () => {
    const xml = "<urlset><url><loc>https://x.test/en</loc></url><url><loc> https://x.test/fr </loc></url></urlset>";
    expect(sitemapUrls(xml)).toEqual(["https://x.test/en", "https://x.test/fr"]);
  });

  it("returns nothing for an empty sitemap", () => {
    expect(sitemapUrls("<urlset></urlset>")).toEqual([]);
  });
});

describe("robotsProblems", () => {
  it("passes a permissive robots.txt", () => {
    expect(robotsProblems("User-agent: *\nAllow: /\nSitemap: https://x.test/sitemap.xml")).toEqual([]);
  });

  it("flags Disallow: /", () => {
    expect(robotsProblems("User-agent: *\nDisallow: /")).toHaveLength(1);
  });
});

describe("language helpers", () => {
  it("detects English function words", () => {
    expect(englishStopwordShare("<p>the cat and the dog are with you</p>")).toBeGreaterThan(0.5);
    expect(englishStopwordShare("<p>le chat mange une pomme rouge</p>")).toBe(0);
  });

  it("finds the other-language hreflang link", () => {
    const html = '<link rel="alternate" hreflang="fr" href="https://x.test/fr/blog/a" />';
    expect(counterpartHref(html, "en")).toBe("https://x.test/fr/blog/a");
    expect(counterpartHref(html, "fr")).toBeUndefined();
  });
});
