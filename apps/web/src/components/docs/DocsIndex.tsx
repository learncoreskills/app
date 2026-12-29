import { useState } from "react";
import { Link } from "react-router-dom";

import "../../docs-help.css";
import { GUIDE_CATEGORIES, filterGuides, listGuides, readingMinutes } from "../../content/loadGuides.js";
import { GUIDE_CATEGORY_KEYS } from "./guideLabels.js";

import { documentationEntries } from "../../content/index.js";
import { useNarrativeDocsIndex } from "../../hooks/useNarrativeDocsIndex.js";
import type { DocStatus, DocumentationEntry } from "../../content/types.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { PlainStringKey } from "../../i18n/strings.js";

const CATEGORY_LABEL_KEYS: Record<DocumentationEntry["category"], PlainStringKey> = {
  spec: "docsIndex.categorySpec",
  product: "docsIndex.categoryProduct",
  architecture: "docsIndex.categoryArchitecture",
};

const STATUS_LABEL_KEYS: Record<DocStatus, PlainStringKey> = {
  shipped: "docsIndex.statusShipped",
  "in-progress": "docsIndex.statusInProgress",
  planned: "docsIndex.statusPlanned",
};

function StatusBadge({ status }: { status: DocStatus }) {
  const { t } = useTranslation();
  return <span className={`docs-badge docs-badge-${status}`}>{t(STATUS_LABEL_KEYS[status])}</span>;
}

export function DocsIndex() {
  const { t, lang } = useTranslation();
  const [query, setQuery] = useState("");
  const guides = filterGuides(listGuides(lang), query);
  const hasGuides = listGuides(lang).length > 0;
  const categories: DocumentationEntry["category"][] = ["spec", "product", "architecture"];

  // 029-independent-deployment (US4): product/architecture docs are now fetched at runtime
  // (contracts/content-index-contract.md §3), the same pattern BlogIndex uses for blogPosts. This
  // hook triggers/tracks that fetch (for the unavailable banner below) — `documentationEntries`
  // itself is read directly, since it always contains the "spec" entries (still build-time
  // inlined, unaffected by this fetch) and gains the "product"/"architecture" entries in place
  // once the fetch resolves (content/index.ts's ensureNarrativeDocsLoaded). Reading `entries` off
  // `docsState` instead would incorrectly hide the always-available spec entries while the
  // narrative fetch is pending/failed.
  const docsState = useNarrativeDocsIndex();

  return (
    <div className="help">
      <header className="help-hero">
        <h1>{t("docsIndex.heading")}</h1>
        <p>{t("docsIndex.intro")}</p>
        {hasGuides && (
          <div className="help-search">
            <label htmlFor="help-search-input">{t("guides.search.label")}</label>
            <input
              id="help-search-input"
              type="search"
              value={query}
              placeholder={t("guides.search.placeholder")}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </header>
      {docsState.status === "unavailable" && (
        <p role="alert" className="help-alert">
          {t("docsIndex.unavailable")}
        </p>
      )}
      {hasGuides && guides.length === 0 && (
        <p role="status" className="help-empty">
          {t("guides.noResults")}
        </p>
      )}
      {GUIDE_CATEGORIES.map((category) => {
        const items = guides.filter((g) => g.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} aria-labelledby={`help-cat-${category}`} className="help-section">
            <h2 id={`help-cat-${category}`}>{t(GUIDE_CATEGORY_KEYS[category])}</h2>
            <ul className="help-grid">
              {items.map((g) => (
                <li key={g.slug} className="help-card">
                  <span className="help-chip">{t(GUIDE_CATEGORY_KEYS[g.category])}</span>
                  <h3>
                    <Link to={`/${lang}/docs/${g.slug}`}>{g.title}</Link>
                  </h3>
                  <p>{g.summary}</p>
                  <span className="help-meta">{t("guides.readingTime", { minutes: readingMinutes(g.words) })}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <details className="help-records">
        <summary>{t("guides.projectRecords")}</summary>
        <p className="help-meta">{t("guides.projectRecordsHint")}</p>
        {categories.map((category) => {
          const categoryEntries = documentationEntries.filter((e) => e.category === category);
          if (categoryEntries.length === 0) {
            return null;
          }
          return (
            <div key={category}>
              <h2 className="docs-category-heading">{t(CATEGORY_LABEL_KEYS[category])}</h2>
              <ul className="docs-entry-list">
                {categoryEntries.map((entry) => (
                  <li key={entry.id}>
                    <Link to={`/${lang}/docs/${entry.id}`}>{entry.title}</Link>
                    {entry.status !== undefined && (
                      <div className="docs-entry-meta">
                        <StatusBadge status={entry.status} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </details>
    </div>
  );
}
