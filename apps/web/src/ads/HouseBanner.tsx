import { useState } from "react";
import { Link } from "react-router-dom";

import { siteConfig, type SiteConfig } from "../config/siteConfig.js";
import { useTranslation } from "../i18n/useTranslation.js";

const DISMISSED_KEY = "lcs.houseBanner.dismissed";

function wasDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/** A small, dismissible, non-blocking banner for screens where ads never appear (inside
 *  activities, child screens): links to About and the donation page. Hidden when no donation URL is
 *  configured; dismissal lasts for the browser session. */
export function HouseBanner({ config = siteConfig }: { config?: SiteConfig }) {
  const { t, lang } = useTranslation();
  const [dismissed, setDismissed] = useState(wasDismissed);

  if (config.donationUrl === "" || dismissed) return null;

  return (
    <aside className="house-banner" aria-label={t("houseBanner.text")}>
      <span>{t("houseBanner.text")}</span>
      <Link to={`/${lang}/about`}>{t("site.footer.about")}</Link>
      <a href={config.donationUrl} target="_blank" rel="noopener noreferrer">
        {t("houseBanner.donate")}
      </a>
      <button
        type="button"
        className="house-banner-dismiss"
        onClick={() => {
          try {
            window.sessionStorage.setItem(DISMISSED_KEY, "1");
          } catch {
            // Storage unavailable: dismissal then lasts only until this component unmounts.
          }
          setDismissed(true);
        }}
      >
        {t("houseBanner.dismiss")}
      </button>
    </aside>
  );
}
