import { Link, useParams } from "react-router-dom";

import { documentationEntries } from "../../content/index.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function DocPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useTranslation();
  const entry = documentationEntries.find((e) => e.id === id);

  if (entry === undefined) {
    return (
      <div>
        <p>{t("docPage.notFound")}</p>
        <Link to={`/${lang}/docs`}>{t("docPage.backToDocumentation")}</Link>
      </div>
    );
  }

  return <MarkdownContent content={entry.content} />;
}
