import { Link, useParams } from "react-router-dom";

import { documentationEntries } from "../../content/index.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { MarkdownContent } from "./MarkdownContent.js";

export function DocPage() {
  const { id } = useParams<{ id: string }>();
  const { lang } = useTranslation();
  const entry = documentationEntries.find((e) => e.id === id);

  if (entry === undefined) {
    return (
      <div>
        <p>This document couldn&apos;t be found.</p>
        <Link to={`/${lang}/docs`}>Back to documentation</Link>
      </div>
    );
  }

  return <MarkdownContent content={entry.content} />;
}
