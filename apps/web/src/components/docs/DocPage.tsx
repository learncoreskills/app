import { Link, useParams } from "react-router-dom";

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
  const needsContentFetch = entry !== undefined && entry.contentUrl !== undefined;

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
