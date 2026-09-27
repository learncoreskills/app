import { useState } from "react";
import { Link } from "react-router-dom";

import { AdSquareCard } from "../AdSquareCard.js";
import { useBlogIndex } from "../../hooks/useBlogIndex.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const POSTS_PER_PAGE = 5;

export function BlogIndex() {
  const { t, lang } = useTranslation();
  const [page, setPage] = useState(0);
  const blogState = useBlogIndex();

  // 029-independent-deployment: the blog index is now fetched at runtime (contracts/
  // content-index-contract.md §3). `not-yet-fetched`/`loading` render the same shell as `loaded`
  // with zero posts (no separate spinner) — the list is simply empty until the fetch resolves,
  // consistent with FR-002-style "shell renders immediately" and avoiding layout flash for the
  // common case where the fetch resolves in well under a render cycle.
  const posts = blogState.status === "loaded" ? blogState.posts : [];
  const pageCount = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const currentPosts = posts.slice(page * POSTS_PER_PAGE, (page + 1) * POSTS_PER_PAGE);

  return (
    <div>
      <div className="card">
        <h1>{t("blogIndex.heading")}</h1>
        <p>{t("blogIndex.intro")}</p>
      </div>
      <AdSquareCard />
      <div className="card">
        {blogState.status === "unavailable" && <p role="alert">{t("blogIndex.unavailable")}</p>}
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
    </div>
  );
}
