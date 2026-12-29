import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";

import "../../docs-help.css";
import { getGuideOrFallback, neighbours, readingMinutes } from "../../content/loadGuides.js";
import { GUIDE_CATEGORY_KEYS } from "./guideLabels.js";

import { documentationEntries } from "../../content/index.js";
import { useNarrativeDocContent } from "../../hooks/useNarrativeDocContent.js";
import { useNarrativeDocsIndex } from "../../hooks/useNarrativeDocsIndex.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function DocPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useTranslation();
  // 029-independent-deployment (US4): documentationEntries always contains the "spec" entries
  // (still build-time inlined) and gains "product"/"architecture" entries in place once the
  // narrative-docs fetch resolves — read it directly (see DocsIndex.tsx's identical rationale)
  // rather than gating the lookup on docsState, which would incorrectly delay finding a "spec"
  // entry (e.g. mastery-and-scoring) until an unrelated fetch settles.
  const docsState = useNarrativeDocsIndex();
  const entry = documentationEntries.find((e) => e.id === id);

  // "spec" entries (loadSpecs.ts) stay build-time inlined with `content` already populated and no
  // `contentUrl` — only "product"/"architecture" entries (loadNarrativeDocs.ts) need the on-demand
  // fetch (contracts/content-index-contract.md §3), mirroring BlogPostPage's useBlogPostContent.
  // The hook is called unconditionally (rules of hooks) with an empty contentUrl until `entry`
  // resolves or when it's a "spec" entry with no contentUrl of its own.
  const contentState = useNarrativeDocContent(entry?.contentUrl ?? "");
  const guide = id === undefined ? undefined : getGuideOrFallback(id, lang);
  const guideTitle = guide?.title;
  useEffect(() => {
    if (guideTitle !== undefined) document.title = guideTitle;
  }, [guideTitle]);
  const needsContentFetch = entry !== undefined && entry.contentUrl !== undefined;

  if (guide !== undefined) {
    const { prev, next } = neighbours(guide.slug, lang);
    return (
      <article className="help-article">
        <nav aria-label={t("guide.breadcrumbLabel")} className="help-breadcrumb">
          <ol>
            <li>
              <Link to={`/${lang}/docs`}>{t("guide.breadcrumbHelp")}</Link>
            </li>
            <li aria-current="page">{t(GUIDE_CATEGORY_KEYS[guide.category])}</li>
          </ol>
        </nav>
        <h1>{guide.title}</h1>
        <p className="help-lede">{guide.summary}</p>
        <p className="help-meta">{t("guides.readingTime", { minutes: readingMinutes(guide.words) })}</p>
        <div className="help-body">
          <MarkdownContent content={guide.body} />
        </div>
        <nav aria-label={t("guide.navLabel")} className="help-pager">
          {prev !== undefined ? (
            <Link to={`/${lang}/docs/${prev.slug}`} rel="prev">
              <span className="help-meta">{t("guide.previous")}</span>
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next !== undefined && (
            <Link to={`/${lang}/docs/${next.slug}`} rel="next" className="help-pager-next">
              <span className="help-meta">{t("guide.next")}</span>
              {next.title}
            </Link>
          )}
        </nav>
        <p>
          <Link to={`/${lang}/docs`} className="help-back">
            {t("guide.backToAll")}
          </Link>
        </p>
      </article>
    );
  }

  if (entry === undefined && docsState.status === "unavailable") {
    return (
      <div className="card">
        <p role="alert">{t("docPage.unavailable")}</p>
        <Link to={`/${lang}/docs`}>{t("docPage.backToDocumentation")}</Link>
      </div>
    );
  }

  if (entry === undefined && docsState.status === "loaded") {
    // A "spec" id would already have been found above regardless of docsState (documentationEntries
    // always contains those), so any id still unmatched once the narrative-docs fetch has
    // resolved can only be a genuinely-missing product/architecture id.
    return (
      <div className="card">
        <p>{t("docPage.notFound")}</p>
        <Link to={`/${lang}/docs`}>{t("docPage.backToDocumentation")}</Link>
      </div>
    );
  }

  if (entry === undefined) {
    // `not-yet-fetched` / `loading`: the narrative-docs fetch hasn't resolved yet, so we don't yet
    // know if this id names a product/architecture doc — render nothing rather than a premature
    // "not found" (avoids a loading-state flash of the wrong message), mirroring BlogPostPage.
    return null;
  }

  if (needsContentFetch && contentState.status === "unavailable") {
    return (
      <div className="card">
        <p role="alert">{t("docPage.unavailable")}</p>
        <Link to={`/${lang}/docs`}>{t("docPage.backToDocumentation")}</Link>
      </div>
    );
  }

  const content = needsContentFetch
    ? contentState.status === "loaded"
      ? contentState.content
      : ""
    : entry.content;

  return (
    <div className="card">
      <MarkdownContent content={content} />
    </div>
  );
}
