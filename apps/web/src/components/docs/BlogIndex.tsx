import { useState } from "react";
import { Link } from "react-router-dom";

import { blogPosts } from "../../content/index.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const POSTS_PER_PAGE = 5;

export function BlogIndex() {
  const { t, lang } = useTranslation();
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(blogPosts.length / POSTS_PER_PAGE));
  const currentPosts = blogPosts.slice(page * POSTS_PER_PAGE, (page + 1) * POSTS_PER_PAGE);

  return (
    <div>
      <h1>{t("blogIndex.heading")}</h1>
      <p>{t("blogIndex.intro")}</p>
      <ul className="docs-entry-list">
        {currentPosts.map((post) => (
          <li key={post.id}>
            <Link to={`/${lang}/blog/${post.id}`}>{post.title}</Link>
            <div className="docs-entry-meta">{post.date}</div>
            {post.summary.length > 0 && <p className="docs-entry-summary">{post.summary}</p>}
          </li>
        ))}
      </ul>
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
  );
}
