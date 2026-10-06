import { describe, expect, it } from "vitest";

import type { BlogPost } from "../content/types.js";

import { articleBodyHtml, footerHtml, legalBodyHtml } from "./prerenderBody.js";

describe("prerenderBody", () => {
  it("writes the whole legal text into the HTML", () => {
    const html = legalBodyHtml("privacy", "en");
    expect(html).toContain("Privacy policy");
    expect(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length).toBeGreaterThan(300);
  });

  it("writes French legal text for fr", () => {
    expect(legalBodyHtml("contact", "fr")).toContain("Contact");
    expect(legalBodyHtml("about", "fr")).toContain("À propos");
  });

  it("renders footer links per language", () => {
    expect(footerHtml("en")).toContain('href="/en/privacy"');
    expect(footerHtml("fr")).toContain('href="/fr/contact"');
  });
});

describe("articleBodyHtml (058 FR-021)", () => {
  const post: BlogPost = {
    id: "2026-10-20-place-value.fr", slug: "place-value", lang: "fr", kind: "article", grade: "1re–2e année", topics: [], words: 900,
    reviewed: true, date: "2026-10-20", title: "T", summary: "S", contentUrl: "x.md", content: "",
  };

  it("writes the post text and byline into the HTML", () => {
    const words = Array.from({ length: 320 }, (_, i) => `mot${i}`).join(" ");
    const html = articleBodyHtml(post, `# Titre\n\n${words}`);
    expect(html).toContain("<h1>Titre</h1>");
    expect(html).toContain("mot319");
    expect(html).toContain("2026-10-20 · 1re–2e année · Par l&#x27;équipe learnCoreSkills");
    expect(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length).toBeGreaterThan(300);
  });

  it("gives project news a byline without the author line", () => {
    const news: BlogPost = { ...post, kind: "news", lang: "en" };
    delete news.grade;
    const html = articleBodyHtml(news, "# Day 1\n\nText.");
    expect(html).toContain("2026-10-20");
    expect(html).not.toContain("learnCoreSkills team");
  });
});
