import { useParams } from "react-router-dom";

import "../docs.css";
import { loadLegal, isLegalPageId } from "../content/loadLegal.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { MarkdownContent } from "./docs/MarkdownContent.js";
import { NotFoundPage } from "./NotFoundPage.js";

/** 058-adsense-compliance: Privacy / About / Contact, rendered from build-time markdown for the
 *  current language (no runtime fetch, so they work even when distrib content is down). */
export function LegalPage({ page }: { page?: string }) {
  const { lang } = useTranslation();
  const params = useParams<{ page: string }>();
  const id = page ?? params.page ?? "";
  if (!isLegalPageId(id)) return <NotFoundPage />;
  return (
    <div className="docs-theme">
      <main className="docs-main">
        <div className="card">
          <MarkdownContent content={loadLegal(id, lang)} />
        </div>
      </main>
    </div>
  );
}
