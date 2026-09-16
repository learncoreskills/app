import { Link } from "react-router-dom";

import { documentationEntries } from "../../content/index.js";
import type { DocStatus, DocumentationEntry } from "../../content/types.js";
import { useTranslation } from "../../i18n/useTranslation.js";

const CATEGORY_LABELS: Record<DocumentationEntry["category"], string> = {
  spec: "Specifications",
  product: "Product",
  architecture: "Architecture",
};

const STATUS_LABELS: Record<DocStatus, string> = {
  shipped: "Shipped",
  "in-progress": "In Progress",
  planned: "Planned",
};

function StatusBadge({ status }: { status: DocStatus }) {
  return <span className={`docs-badge docs-badge-${status}`}>{STATUS_LABELS[status]}</span>;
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
            <h2 className="docs-category-heading">{CATEGORY_LABELS[category]}</h2>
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
