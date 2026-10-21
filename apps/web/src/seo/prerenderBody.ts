import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { MarkdownContent } from "../components/docs/MarkdownContent.js";
import { LegalPage } from "../components/LegalPage.js";
import type { Guide } from "../content/loadGuides.js";
import { splitPosts } from "../content/loadBlog.js";
import type { BlogPost } from "../content/types.js";
import { SiteFooter } from "../components/SiteFooter.js";
import { strings } from "../i18n/strings.js";
import type { LegalPageId } from "../content/loadLegal.js";
import type { Language } from "@learncoreskills/preferences";

function inRouter(lang: Language, child: ReturnType<typeof createElement>): string {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [`/${lang}/`] },
      createElement(Routes, null, createElement(Route, { path: "/:lang/*", element: child })),
    ),
  );
}

/** 058-adsense-compliance (FR-021, plan Decision 7): full body text of a legal page, written into
 *  the prerendered HTML so crawlers see it without executing scripts. */
export function legalBodyHtml(page: LegalPageId, lang: Language): string {
  return inRouter(lang, createElement(LegalPage, { page }));
}

/** The site footer (Privacy/About/Contact links) for the prerendered root container. */
export function footerHtml(lang: Language): string {
  return inRouter(lang, createElement(SiteFooter));
}

/** A blog post's text and byline as static HTML (FR-021), the same content the SPA renders. */
export function articleBodyHtml(post: BlogPost, markdown: string): string {
  const byline = [
    post.date,
    post.grade,
    post.kind === "article" ? strings[post.lang]["blog.authorLine"] : undefined,
  ]
    .filter((part): part is string => part !== undefined && part !== "")
    .join(" · ");
  return inRouter(
    post.lang,
    createElement(
      "div",
      { className: "docs-theme" },
      createElement(
        "main",
        { className: "docs-main" },
        createElement(
          "div",
          { className: "card" },
          createElement("p", { className: "docs-entry-meta" }, byline),
          createElement(MarkdownContent, { content: markdown }),
        ),
      ),
    ),
  );
}

/** The blog index as static HTML: every post of the language as a crawlable link with its summary
 *  (the SPA fetches the list at runtime, so crawlers that don't run scripts would see no posts). */
export function blogIndexBodyHtml(posts: BlogPost[], lang: Language): string {
  const { articles, news } = splitPosts(posts, lang);
  const t = strings[lang];
  const list = (items: BlogPost[]) =>
    createElement(
      "ul",
      { className: "docs-entry-list" },
      items.map((post) =>
        createElement(
          "li",
          { key: post.id },
          createElement("a", { href: `/${lang}/blog/${post.id}` }, post.title),
          createElement(
            "div",
            { className: "docs-entry-meta" },
            [post.date, post.grade]
              .filter((p): p is string => p !== undefined && p !== "")
              .join(" · "),
          ),
          post.summary.length > 0 &&
            createElement("p", { className: "docs-entry-summary" }, post.summary),
        ),
      ),
    );
  return inRouter(
    lang,
    createElement(
      "div",
      { className: "docs-theme" },
      createElement(
        "main",
        { className: "docs-main" },
        createElement(
          "div",
          { className: "card" },
          createElement("h1", null, t["blogIndex.heading"]),
          createElement("p", null, t["blogIndex.intro"]),
        ),
        createElement(
          "div",
          { className: "card" },
          articles.length > 0 &&
            createElement(
              "section",
              null,
              createElement("h2", null, t["blog.section.articles"]),
              list(articles),
            ),
          news.length > 0 &&
            createElement(
              "section",
              null,
              createElement("h2", null, t["blog.section.news"]),
              list(news),
            ),
        ),
      ),
    ),
  );
}

/** A help guide's title, summary and Markdown body as static HTML (FR-021), the same content
 *  `DocPage` renders in the SPA. */
export function guideBodyHtml(guide: Guide): string {
  return inRouter(
    guide.lang,
    createElement(
      "div",
      { className: "docs-theme" },
      createElement(
        "main",
        { className: "docs-main" },
        createElement(
          "article",
          { className: "card help-article" },
          createElement("h1", null, guide.title),
          createElement("p", { className: "help-lede" }, guide.summary),
          createElement("div", { className: "help-body" }, createElement(MarkdownContent, { content: guide.body })),
        ),
      ),
    ),
  );
}
