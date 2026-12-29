import { Link, Navigate, useParams } from "react-router-dom";

import { useBlogIndex } from "../../hooks/useBlogIndex.js";
import { useBlogPostContent } from "../../hooks/useBlogPostContent.js";
import "../../docs-help.css";
import { readingMinutes } from "../../content/loadGuides.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { AdSlot } from "../../ads/AdSlot.js";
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
    // 058: the diary's old ids were bare slugs; keep an in-app link to one working.
    const renamed = blogState.posts.find((p) => p.kind === "news" && p.slug === id);
    if (renamed !== undefined) return <Navigate to={`/en/blog/${renamed.id}`} replace />;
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

  // The post exists, but not in this URL's language: say so and link to the real page rather than
  // showing text in the wrong language (contracts/article-and-index.md §3).
  if (post.lang !== lang) {
    return (
      <div className="card">
        <p role="status">{t("site.otherLanguageNotice")}</p>
        <Link to={`/${post.lang}/blog/${post.id}`}>{t("site.otherLanguageNotice.link")}</Link>
      </div>
    );
  }

  const content = contentState.status === "loaded" ? contentState.content : "";
  const counterpart =
    blogState.status === "loaded"
      ? blogState.posts.find((p) => p.slug === post.slug && p.lang !== post.lang && p.kind === post.kind)
      : undefined;

  return (
    <div className="card help-article">
      <p>
        <Link to={`/${lang}/blog`} className="help-back">
          {t("blogPostPage.backToBlog")}
        </Link>
      </p>
      <p className="help-meta help-postmeta">
        <time dateTime={post.date}>{post.date}</time>
        {post.grade !== undefined && <span className="help-chip">{post.grade}</span>}
        <span>{t("guides.readingTime", { minutes: readingMinutes(post.words) })}</span>
        {post.kind === "article" ? <span>{t("blog.authorLine")}</span> : null}
        {counterpart !== undefined && (
          <Link to={`/${counterpart.lang}/blog/${counterpart.id}`} hrefLang={counterpart.lang}>
            {t("blogPost.otherLanguage")}
          </Link>
        )}
      </p>
      <MarkdownContent content={content} />
      <AdSlot kind={post.kind === "news" ? "news" : "article"} visibleText={content} />
    </div>
  );
}
