import { Link, useParams } from "react-router-dom";

import { blogPosts } from "../../content/index.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useTranslation();
  const post = blogPosts.find((p) => p.id === id);

  if (post === undefined) {
    return (
      <div>
        <p>{t("blogPostPage.notFound")}</p>
        <Link to={`/${lang}/blog`}>{t("blogPostPage.backToBlog")}</Link>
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
