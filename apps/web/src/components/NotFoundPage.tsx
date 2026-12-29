import { Link } from "react-router-dom";

import { useTranslation } from "../i18n/useTranslation.js";

/** 047-flatten-subject-urls (research.md Decision 3): the app never had a real not-found page —
 *  any unmatched route rendered blank. Used as the catch-all both inside `LanguageRoutes` (old
 *  `subjects`-shaped URLs, FR-006, keeps the language prefix and `AppNav` chrome) and at
 *  `AppShell`'s top level (a bare unmatched path with no `:lang` segment at all). */
export function NotFoundPage() {
  const { t, lang } = useTranslation();

  return (
    <main className="app-shell card">
      <h1>{t("notFoundPage.heading")}</h1>
      <p>{t("notFoundPage.message")}</p>
      <Link to={`/${lang}/`}>{t("nav.home")}</Link>
    </main>
  );
}
