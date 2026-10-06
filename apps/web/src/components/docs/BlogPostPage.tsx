import { Link, useParams } from "react-router-dom";

import { useBlogIndex } from "../../hooks/useBlogIndex.js";
import { useBlogPostContent } from "../../hooks/useBlogPostContent.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { AdSquareCard } from "../AdSquareCard.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useTranslation();
  const blogState = useBlogIndex();
  const post = blogState.status === "loaded" ? blogState.posts.find((p) => p.id === id) : undefined;

  // A post's contentUrl is fetched on demand once the index has resolved it (contracts/
  // content-index-contract.md §3: a per-entry fetch failure is scoped to this one post). The hook
  // is called unconditionally (rules of hooks) with an empty contentUrl until `post` resolves;
  // fetchBlogPostContent("") 404s harmlessly and is replaced the moment `post` is found.
  const contentState = useBlogPostContent(post?.contentUrl ?? "");

  if (blogState.status === "unavailable") {
    return (
      <div className="card">
        <p role="alert">{t("blogPostPage.unavailable")}</p>
        <Link to={`/${lang}/blog`}>{t("blogPostPage.backToBlog")}</Link>
      </div>
    );
  }

  if (blogState.status === "loaded" && post === undefined) {
    return (
      <div className="card">
        <p>{t("blogPostPage.notFound")}</p>
        <Link to={`/${lang}/blog`}>{t("blogPostPage.backToBlog")}</Link>
      </div>
    );
  }

  if (post === undefined) {
    // `not-yet-fetched` / `loading`: index still in flight, so we don't yet know if this id
    // exists — render nothing rather than a premature "not found" (avoids a loading-state flash
    // of the wrong message).
    return null;
  }

  if (contentState.status === "unavailable") {
    return (
      <div className="card">
        <p role="alert">{t("blogPostPage.unavailable")}</p>
        <Link to={`/${lang}/blog`}>{t("blogPostPage.backToBlog")}</Link>
      </div>
    );
  }

  const content = contentState.status === "loaded" ? contentState.content : "";

  return (
    <div className="card">
      <p className="docs-entry-meta">{post.date}</p>
      <MarkdownContent content={content} />
      <AdSquareCard content={content} />
    </div>
  );
}
