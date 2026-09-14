import { Link } from "react-router-dom";

import { blogPosts } from "../../content/index.js";

export function BlogIndex() {
  return (
    <div>
      <h1>Blog</h1>
      <p>Development updates and progress notes, newest first.</p>
      <ul className="docs-entry-list">
        {blogPosts.map((post) => (
          <li key={post.id}>
            <Link to={`/blog/${post.id}`}>{post.title}</Link>
            <div className="docs-entry-meta">{post.date}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
