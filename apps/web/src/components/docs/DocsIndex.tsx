import { Link } from "react-router-dom";

import { AdSquareCard } from "../AdSquareCard.js";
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
    <div>
      <div className="card">
        <h1>{t("docsIndex.heading")}</h1>
        <p>{t("docsIndex.intro")}</p>
      </div>
      <AdSquareCard />
      <div className="card">
        {docsState.status === "unavailable" && <p role="alert">{t("docsIndex.unavailable")}</p>}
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
      </div>
    </div>
  );
}
