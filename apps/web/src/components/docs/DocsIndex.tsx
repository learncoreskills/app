import { Link } from "react-router-dom";

import { documentationEntries } from "../../content/index.js";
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

  return (
    <div>
      <h1>{t("docsIndex.heading")}</h1>
      <p>{t("docsIndex.intro")}</p>
      {categories.map((category) => {
        const entries = documentationEntries.filter((e) => e.category === category);
        if (entries.length === 0) {
          return null;
        }
        return (
          <div key={category}>
            <h2 className="docs-category-heading">{t(CATEGORY_LABEL_KEYS[category])}</h2>
            <ul className="docs-entry-list">
              {entries.map((entry) => (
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
  );
}
