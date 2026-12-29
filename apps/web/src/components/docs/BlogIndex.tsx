import { useState } from "react";
import { Link } from "react-router-dom";

import { useBlogIndex } from "../../hooks/useBlogIndex.js";
import { splitPosts } from "../../content/loadBlog.js";
import type { BlogPost } from "../../content/types.js";
import "../../docs-help.css";
import { readingMinutes } from "../../content/loadGuides.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const POSTS_PER_PAGE = 5;

function ArticleCards({ posts }: { posts: BlogPost[] }) {
  const { t, lang } = useTranslation();
  return (
    <ul className="help-grid">
      {posts.map((post) => (
        <li key={post.id} className="help-card">
          {post.grade !== undefined && <span className="help-chip">{post.grade}</span>}
          <h3>
            <Link to={`/${lang}/blog/${post.id}`}>{post.title}</Link>
          </h3>
          {post.summary.length > 0 && <p>{post.summary}</p>}
          <span className="help-meta">{t("guides.readingTime", { minutes: readingMinutes(post.words) })}</span>
        </li>
      ))}
    </ul>
  );
}

function PostList({ posts }: { posts: BlogPost[] }) {
  const { lang } = useTranslation();
  return (
    <ul className="help-news">
      {posts.map((post) => (
        <li key={post.id}>
          <time dateTime={post.date} className="help-meta">{post.date}</time>
          <Link to={`/${lang}/blog/${post.id}`}>{post.title}</Link>
          {post.summary.length > 0 && <p className="docs-entry-summary">{post.summary}</p>}
        </li>
      ))}
    </ul>
  );
}

export function BlogIndex() {
  const { t, lang } = useTranslation();
  const [page, setPage] = useState(0);
  const blogState = useBlogIndex();

  // 029-independent-deployment: the blog index is now fetched at runtime (contracts/
  // content-index-contract.md §3). `not-yet-fetched`/`loading` render the same shell as `loaded`
  // with zero posts (no separate spinner) — the list is simply empty until the fetch resolves,
  // consistent with FR-002-style "shell renders immediately" and avoiding layout flash for the
  // common case where the fetch resolves in well under a render cycle.
  // 058-adsense-compliance: two sections — Articles (reviewed guidance for parents, this language)
  // and Project news (the diary, paginated).
  const { articles, news } = splitPosts(blogState.status === "loaded" ? blogState.posts : [], lang);
  const pageCount = Math.max(1, Math.ceil(news.length / POSTS_PER_PAGE));
  const currentNews = news.slice(page * POSTS_PER_PAGE, (page + 1) * POSTS_PER_PAGE);

  return (
    <div className="help">
      <header className="help-hero">
        <h1>{t("blogIndex.heading")}</h1>
        <p>{t("blogIndex.intro")}</p>
      </header>
      <div>
        {blogState.status === "unavailable" && <p role="alert" className="help-alert">{t("blogIndex.unavailable")}</p>}
        {articles.length > 0 && (
          <section aria-labelledby="blog-articles-heading" className="help-section">
            <h2 id="blog-articles-heading">{t("blog.section.guides")}</h2>
            <ArticleCards posts={articles} />
          </section>
        )}
        {news.length > 0 && (
          <section aria-labelledby="blog-news-heading" className="help-section">
            <h2 id="blog-news-heading">{t("blog.section.news")}</h2>
            <PostList posts={currentNews} />
          </section>
        )}
        {pageCount > 1 && (
          <nav className="docs-pagination" aria-label={t("blogIndex.paginationAriaLabel")}>
            <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page === 0}>
              {t("blogIndex.previous")}
            </button>
            <span className="docs-entry-meta">
              {t("blogIndex.pageOf", { page: page + 1, pageCount })}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pageCount - 1}
            >
              {t("blogIndex.next")}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
