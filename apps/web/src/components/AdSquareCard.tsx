import { useEffect } from "react";

import { useTranslation } from "../i18n/useTranslation.js";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const AD_CLIENT = "ca-pub-2503112416832365";
// Moved from index.html's static post-#root placement (see index.html's page-level ad config
// comment) — same slot, now sized as a fixed 200x200 "Square" unit instead of auto/full-width.
const AD_SLOT = "9683901947";

/** Ad card sitting between the Subjects and Coming Soon cards on the home page.
 *  In local dev, `adsbygoogle.js` won't get real ad fill for an unapproved (localhost) domain
 *  anyway, and requesting real ads from a dev machine risks being flagged as invalid traffic —
 *  so `import.meta.env.DEV` swaps in a static mock of the same 200x200 footprint instead of
 *  calling into adsbygoogle at all. */
export function AdSquareCard() {
  const { t } = useTranslation();

  useEffect(() => {
    if (import.meta.env.DEV) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script may be blocked (ad blockers, offline) — the card still renders, just empty.
    }
  }, []);

  return (
    <div className="card ad-card">
      <span className="ad-card-label">{t("adCard.label")}</span>
      {import.meta.env.DEV ? (
        <div className="ad-card-placeholder" title={t("adCard.devPlaceholder")}>
          <span className="ad-card-placeholder-size">200 × 200</span>
        </div>
      ) : (
        <ins
          className="adsbygoogle"
          style={{ display: "inline-block", width: 200, height: 200 }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOT}
        />
      )}
    </div>
  );
}
