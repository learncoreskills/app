import { useState } from "react";
import { Link } from "react-router-dom";

import { blogPosts } from "../../content/index.js";

const POSTS_PER_PAGE = 5;

export function BlogIndex() {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(blogPosts.length / POSTS_PER_PAGE));
  const currentPosts = blogPosts.slice(page * POSTS_PER_PAGE, (page + 1) * POSTS_PER_PAGE);

  return (
    <div>
      <h1>Blog</h1>
      <p>The story of this project, one post per day, newest first.</p>
      <ul className="docs-entry-list">
        {currentPosts.map((post) => (
          <li key={post.id}>
            <Link to={`/blog/${post.id}`}>{post.title}</Link>
            <div className="docs-entry-meta">{post.date}</div>
            {post.summary.length > 0 && <p className="docs-entry-summary">{post.summary}</p>}
          </li>
        ))}
      </ul>
      {pageCount > 1 && (
        <nav className="docs-pagination" aria-label="Blog pages">
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page === 0}>
            Previous
          </button>
          <span className="docs-entry-meta">
            Page {page + 1} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= pageCount - 1}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
