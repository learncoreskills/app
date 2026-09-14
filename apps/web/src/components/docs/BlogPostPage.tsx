import { Link, useParams } from "react-router-dom";

import { blogPosts } from "../../content/index.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const post = blogPosts.find((p) => p.id === id);

  if (post === undefined) {
    return (
      <div>
        <p>This post couldn&apos;t be found.</p>
        <Link to="/blog">Back to blog</Link>
      </div>
    );
  }

  return (
    <div>
      <p className="docs-entry-meta">{post.date}</p>
      <MarkdownContent content={post.content} />
    </div>
  );
}
