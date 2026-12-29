import { Link } from "react-router-dom";

import { useTranslation } from "../i18n/useTranslation.js";

/** 058-adsense-compliance (FR-003): links to the trust pages on every route, including 404. */
export function SiteFooter() {
  const { t, lang } = useTranslation();
  return (
    <footer className="site-footer">
      <nav aria-label="Site">
        <Link to={`/${lang}/privacy`}>{t("site.footer.privacy")}</Link>
        {" · "}
        <Link to={`/${lang}/about`}>{t("site.footer.about")}</Link>
        {" · "}
        <Link to={`/${lang}/contact`}>{t("site.footer.contact")}</Link>
        {" · "}
        <Link to={`/${lang}/terms`}>{t("site.footer.terms")}</Link>
        {" · "}
        <a href="https://www.facebook.com/learncoreskills" target="_blank" rel="noopener noreferrer">
          {t("site.footer.facebook")}
        </a>
      </nav>
    </footer>
  );
}
